// Tests de sécurité de l'espace admin :  npm test
// Base et photos jetables, compte d'essai au mot de passe tiré au hasard à chaque passage.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

const dossier = mkdtempSync(path.join(os.tmpdir(), 'musee-test-'));
process.env.MUSEE_DB = path.join(dossier, 'musee.db');
process.env.MUSEE_IMAGES = path.join(dossier, 'images');
delete process.env.NODE_ENV;
delete process.env.SITE_ORIGINE;
delete process.env.TRUST_PROXY;
mkdirSync(process.env.MUSEE_IMAGES);

const { creerApp } = await import('../server/app.js');
const { creerAdmin, ouvrirSession, trouverAdmin } = await import('../server/admin/comptes.js');
const { db, lireOeuvre } = await import('../server/db.js');

const motDePasse = randomBytes(18).toString('base64url');
const serveurs = [];
const credits = { alt: 'Essai', credit: 'Essai', licence: 'CC0', source: 'https://exemple.fr/photo' };
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]).toString('base64');

// Une application neuve par groupe : les compteurs d'essais repartent de zéro.
async function demarrer() {
  const serveur = creerApp().listen(0, '127.0.0.1');
  await new Promise((ok) => serveur.once('listening', ok));
  serveurs.push(serveur);
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const demander = (methode, chemin, { corps, cookie, origine = base, entetes = {} } = {}) => fetch(base + chemin, {
    method: methode,
    headers: {
      ...(methode === 'GET' ? {} : { 'content-type': 'application/json', ...(origine ? { origin: origine } : {}) }),
      ...(cookie ? { cookie } : {}),
      ...entetes,
    },
    body: methode === 'GET' ? undefined : typeof corps === 'string' ? corps : JSON.stringify(corps ?? {}),
  });
  const connecter = (identifiant, mdp, options = {}) => demander('POST', '/api/admin/connexion', { corps: { identifiant, motDePasse: mdp }, ...options });
  return { base, demander, connecter };
}
const session = () => `musee_admin=${ouvrirSession(trouverAdmin('essai').id)}`;

before(() => creerAdmin('essai', motDePasse));
after(() => {
  serveurs.forEach((s) => s.close());
  db.close();
  rmSync(dossier, { recursive: true, force: true });
});

describe('comptes', () => {
  test('un seul compte, mot de passe jamais en clair', async () => {
    await assert.rejects(creerAdmin('second', motDePasse), /existe déjà/);
    const ligne = db.prepare('SELECT * FROM admins').get();
    assert.ok(!JSON.stringify(ligne).includes(motDePasse));
    assert.equal(ligne.sel.length, 32);
  });

  test('douze caractères au moins', async () => {
    const { changerMotDePasse } = await import('../server/admin/comptes.js');
    await assert.rejects(changerMotDePasse('essai', 'onze-signes'), /12 caractères/);
  });
});

describe('connexion', () => {
  test('mauvais mot de passe et identifiant inconnu : même réponse', async () => {
    const { connecter } = await demarrer();
    const a = await connecter('essai', 'ce-n-est-pas-le-bon');
    const b = await connecter('personne', 'ce-n-est-pas-le-bon');
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.deepEqual(await a.json(), await b.json());
    assert.equal(a.headers.get('set-cookie'), null);
  });

  test('cookie protégé, jeton absent de la base', async () => {
    const { connecter } = await demarrer();
    const reponse = await connecter('essai', motDePasse);
    assert.equal(reponse.status, 200);
    const cookie = reponse.headers.get('set-cookie');
    for (const attribut of [/HttpOnly/, /SameSite=Strict/, /Path=\//, /Max-Age=28800/]) assert.match(cookie, attribut);
    assert.doesNotMatch(cookie, /Secure/); // en HTTP local
    const jeton = cookie.split(';')[0].split('=')[1];
    assert.ok(Buffer.from(jeton, 'base64url').length === 32);
    assert.ok(!JSON.stringify(db.prepare('SELECT * FROM sessions').all()).includes(jeton));
  });

  test('cookie « Secure » derrière HTTPS', async () => {
    const { base, connecter } = await demarrer();
    const https = base.replace('http:', 'https:');
    const reponse = await connecter('essai', motDePasse, { origine: https, entetes: { 'x-forwarded-proto': 'https' } });
    assert.match(reponse.headers.get('set-cookie'), /; Secure/);
  });

  test('cinq essais ratés, puis refus même avec le bon mot de passe', async () => {
    const { connecter } = await demarrer();
    for (let i = 0; i < 5; i += 1) assert.equal((await connecter(`inconnu-${i}`, 'ce-n-est-pas-le-bon')).status, 401);
    assert.equal((await connecter('essai', motDePasse)).status, 429);
  });

  test('verrou par identifiant, même en changeant d\'adresse', async () => {
    const { connecter } = await demarrer();
    const depuis = (n) => ({ entetes: { 'x-forwarded-for': `203.0.113.${n}` } });
    for (let i = 0; i < 5; i += 1) assert.equal((await connecter('essai', 'ce-n-est-pas-le-bon', depuis(i))).status, 401);
    assert.equal((await connecter('essai', motDePasse, depuis(99))).status, 429);
  });
});

describe('protection des routes', () => {
  test('sans session : 401 partout', async () => {
    const { demander } = await demarrer();
    const routes = [
      ['GET', '/api/admin/moi'], ['GET', '/api/admin/contenu'], ['GET', '/api/admin/tableau'],
      ['GET', '/api/admin/oeuvres/smartphone/consequences'], ['GET', '/api/admin/journal'], ['POST', '/api/admin/oeuvres-lot/salle'], ['GET', '/api/admin/oeuvres/smartphone/modification'],
      ['POST', '/api/admin/oeuvres'], ['PUT', '/api/admin/oeuvres/smartphone'], ['DELETE', '/api/admin/oeuvres/smartphone'],
      ['POST', '/api/admin/salles'], ['DELETE', '/api/admin/salles/sante'], ['PUT', '/api/admin/photos/oeuvres/smartphone'],
    ];
    for (const [methode, chemin] of routes) {
      assert.equal((await demander(methode, chemin)).status, 401, `${methode} ${chemin}`);
      assert.equal((await demander(methode, chemin, { cookie: 'musee_admin=invente' })).status, 401);
    }
    assert.ok(lireOeuvre('smartphone'));
  });

  test('session expirée ou fermée : 401', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    assert.equal((await demander('GET', '/api/admin/moi', { cookie })).status, 200);
    assert.equal((await demander('POST', '/api/admin/deconnexion', { cookie })).status, 200);
    assert.equal((await demander('GET', '/api/admin/moi', { cookie })).status, 401);
    const autre = session();
    db.prepare('UPDATE sessions SET expire_le = ?').run(Date.now() - 1);
    assert.equal((await demander('GET', '/api/admin/moi', { cookie: autre })).status, 401);
  });

  test('autre origine ou origine absente : 403, rien ne change', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    for (const origine of ['https://ailleurs.example', 'null', null]) {
      assert.equal((await demander('DELETE', '/api/admin/oeuvres/smartphone', { cookie, origine })).status, 403, String(origine));
    }
    assert.ok(lireOeuvre('smartphone'));
  });

  test('un envoi qui n\'est pas du JSON est refusé', async () => {
    const { demander } = await demarrer();
    const reponse = await demander('POST', '/api/admin/deconnexion', { cookie: session(), entetes: { 'content-type': 'text/plain' } });
    assert.equal(reponse.status, 415);
  });

  test('la limite de 1 Ko reste pour le site public', async () => {
    const { demander } = await demarrer();
    assert.equal((await demander('POST', '/api/votes', { corps: { oeuvreId: 'x'.repeat(2000) } })).status, 413);
  });
});

describe('mon compte', () => {
  // Mots de passe d'essai tirés au hasard ; le compte retrouve celui du départ après chaque test.
  const autre = randomBytes(18).toString('base64url');
  const modifier = (demander, cookie, corps) => demander('PUT', '/api/admin/compte', { cookie, corps: { identifiant: 'essai', actuel: motDePasse, nouveau: '', confirmation: '', ...corps } });
  const changer = (demander, cookie, corps) => modifier(demander, cookie, { nouveau: autre, confirmation: autre, ...corps });
  const renommer = (demander, cookie, corps) => modifier(demander, cookie, { identifiant: 'nouveau-nom', ...corps });
  const refuses = async (reponse) => Object.keys((await reponse.json()).champs).sort();
  const moi = async (demander, cookie) => (await demander('GET', '/api/admin/moi', { cookie })).json();

  test('sans session : 401 ; autre origine : 403', async () => {
    const { demander } = await demarrer();
    assert.equal((await changer(demander)).status, 401);
    assert.equal((await renommer(demander)).status, 401);
    const reponse = await demander('PUT', '/api/admin/compte', { cookie: session(), origine: 'https://ailleurs.example' });
    assert.equal(reponse.status, 403);
  });

  test('mot de passe actuel faux ou absent : refusé, rien ne change', async () => {
    const { demander, connecter } = await demarrer();
    const cookie = session();
    for (const actuel of ['ce-n-est-pas-le-bon', '']) {
      const reponse = await modifier(demander, cookie, { identifiant: 'nouveau-nom', nouveau: autre, confirmation: autre, actuel });
      assert.equal(reponse.status, 400);
      assert.deepEqual(await refuses(reponse), ['actuel']);
    }
    assert.equal((await connecter('essai', motDePasse)).status, 200);
  });

  test('rien à changer : refusé', async () => {
    const { demander } = await demarrer();
    const reponse = await modifier(demander, session(), { identifiant: ' Essai ' });
    assert.equal(reponse.status, 400);
    assert.equal((await reponse.json()).erreur, 'Aucune modification à enregistrer.');
  });

  test('cinq mots de passe faux, puis verrou, même avec le bon', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    for (let i = 0; i < 5; i += 1) assert.equal((await changer(demander, cookie, { actuel: 'ce-n-est-pas-le-bon' })).status, 400);
    const reponse = await renommer(demander, cookie);
    assert.equal(reponse.status, 429);
    assert.equal((await reponse.json()).erreur, 'Trop d\'essais. Réessayez dans 15 minutes.');
  });

  test('mot de passe trop court, identique, égal à l\'identifiant ou mal confirmé : refusé', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    for (const [corps, champs] of [
      [{ nouveau: 'onze-signes', confirmation: 'onze-signes' }, ['nouveau']],
      [{ nouveau: motDePasse, confirmation: motDePasse }, ['nouveau']],
      [{ identifiant: 'un-nom-assez-long', nouveau: 'Un-Nom-Assez-Long', confirmation: 'Un-Nom-Assez-Long' }, ['nouveau']],
      [{ confirmation: `${autre}x` }, ['confirmation']],
      [{ nouveau: '' }, ['confirmation', 'nouveau']],
    ]) {
      const reponse = await changer(demander, cookie, corps);
      assert.equal(reponse.status, 400);
      assert.deepEqual(await refuses(reponse), champs);
    }
    assert.deepEqual(await refuses(await renommer(demander, cookie, { identifiant: 'a b' })), ['identifiant']);
  });

  test('un champ refusé : rien n\'est enregistré, pas même le reste', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    assert.equal((await modifier(demander, cookie, { identifiant: 'nouveau-nom', nouveau: 'court', confirmation: 'court' })).status, 400);
    assert.deepEqual(await moi(demander, cookie), { identifiant: 'essai' });
  });

  test('mot de passe changé : anciennes sessions fermées, jeton renouvelé, journal muet sur le secret', async () => {
    const { demander, connecter } = await demarrer();
    const ici = session();
    const ailleurs = session();
    const reponse = await changer(demander, ici);
    assert.equal(reponse.status, 200);
    assert.deepEqual(await reponse.json(), { identifiant: 'essai', motDePasseChange: true });
    const neuf = reponse.headers.get('set-cookie').split(';')[0];
    assert.notEqual(neuf, ici);
    for (const ancien of [ici, ailleurs]) assert.equal((await demander('GET', '/api/admin/moi', { cookie: ancien })).status, 401);
    assert.equal((await demander('GET', '/api/admin/moi', { cookie: neuf })).status, 200);
    assert.equal((await connecter('essai', motDePasse)).status, 401);
    assert.equal((await connecter('essai', autre)).status, 200);
    const journal = JSON.stringify(db.prepare('SELECT * FROM journal').all());
    assert.match(journal, /mot de passe changé/);
    assert.ok(!journal.includes(autre) && !journal.includes(motDePasse));
    assert.equal((await changer(demander, neuf, { actuel: autre, nouveau: motDePasse, confirmation: motDePasse })).status, 200);
  });

  test('identifiant changé seul : la session reste, l\'ancien nom ne connecte plus', async () => {
    const { demander, connecter } = await demarrer();
    const cookie = session();
    const ailleurs = session();
    const reponse = await renommer(demander, cookie, { identifiant: ' Nouveau-Nom ' });
    assert.equal(reponse.status, 200);
    assert.equal(reponse.headers.get('set-cookie'), null);
    for (const c of [cookie, ailleurs]) assert.deepEqual(await moi(demander, c), { identifiant: 'nouveau-nom' });
    assert.equal((await connecter('essai', motDePasse)).status, 401);
    assert.equal((await connecter('nouveau-nom', motDePasse)).status, 200);
    assert.equal((await modifier(demander, cookie, { identifiant: 'essai' })).status, 200);
  });

  test('les deux d\'un coup : un seul envoi', async () => {
    const { demander, connecter } = await demarrer();
    const reponse = await changer(demander, session(), { identifiant: 'nouveau-nom' });
    assert.equal(reponse.status, 200);
    const neuf = reponse.headers.get('set-cookie').split(';')[0];
    assert.deepEqual(await moi(demander, neuf), { identifiant: 'nouveau-nom' });
    assert.equal((await connecter('nouveau-nom', autre)).status, 200);
    const retour = await modifier(demander, neuf, { identifiant: 'essai', actuel: autre, nouveau: motDePasse, confirmation: motDePasse });
    assert.equal(retour.status, 200);
  });
});

describe('règles du mot de passe (page et serveur)', () => {
  test('force en quatre paliers, mot généré « Excellent » et accepté', async () => {
    const { force, genererMotDePasse, refusNouveauMotDePasse, controlesMotDePasse } = await import('../client/src/admin/regles.js');
    assert.equal(force(''), 0);
    assert.equal(force('court'), 1);
    assert.equal(force('a'.repeat(30)), 1);
    assert.equal(force('abcdefghijkl'), 2);
    assert.equal(force('Abcdefgh-jk1'), 3);
    for (let i = 0; i < 200; i += 1) {
      const mot = genererMotDePasse();
      assert.equal(force(mot), 4);
      assert.equal(refusNouveauMotDePasse(mot, '', 'essai'), null);
    }
    assert.deepEqual(controlesMotDePasse('Un-Nom-Assez-Long', '', 'un-nom-assez-long').map((c) => c.juste), [true, true, false]);
  });
});

describe('envois', () => {
  const photo = async (chemin, contenu) => {
    const { demander } = await demarrer();
    return demander('PUT', `/api/admin/photos/${chemin}`, { cookie: session(), corps: { ...credits, contenu } });
  };
  const fichiers = () => readdirSync(process.env.MUSEE_IMAGES, { recursive: true }).map(String);

  test('un faux .jpg est refusé', async () => {
    for (const faux of ['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', '<?php echo 1;', 'GIF89a0000000000']) {
      assert.equal((await photo('oeuvres/smartphone', Buffer.from(faux).toString('base64'))).status, 415);
    }
    assert.deepEqual(fichiers(), []);
  });

  test('plus de 3 Mo : refusé', async () => {
    const lourd = Buffer.concat([Buffer.from(JPEG, 'base64'), Buffer.alloc(3 * 1024 * 1024)]);
    assert.equal((await photo('oeuvres/smartphone', lourd.toString('base64'))).status, 413);
  });

  test('« ../ » dans un identifiant : refusé, rien n\'est écrit', async () => {
    for (const id of ['..%2F..%2Fevasion', '..%5Cevasion', '%2E%2E%2Fevasion', 'a..b']) {
      assert.equal((await photo(`oeuvres/${id}`, JPEG)).status, 400, id);
    }
    assert.equal((await photo('..%2F..%2Fserver/evasion', JPEG)).status, 404);
    const { demander } = await demarrer();
    const reponse = await demander('POST', '/api/admin/oeuvres', { cookie: session(), corps: { ...lireOeuvre('smartphone'), id: '../evasion' } });
    assert.equal(reponse.status, 400);
    assert.deepEqual(fichiers(), []);
    assert.ok(!existsSync(path.join(dossier, 'evasion.jpg')));
  });

  test('une vraie photo prend le nom de l\'identifiant', async () => {
    const reponse = await photo('oeuvres/smartphone', JPEG);
    assert.equal(reponse.status, 200);
    assert.equal((await reponse.json()).fichier, 'smartphone.jpg');
    assert.ok(existsSync(path.join(process.env.MUSEE_IMAGES, 'oeuvres', 'smartphone.jpg')));
  });

  test('crédits obligatoires et source en https', async () => {
    const { demander } = await demarrer();
    const reponse = await demander('PUT', '/api/admin/photos/oeuvres/smartphone', { cookie: session(), corps: { source: 'javascript:alert(1)' } });
    assert.equal(reponse.status, 400);
    assert.deepEqual(Object.keys((await reponse.json()).champs).sort(), ['alt', 'credit', 'licence', 'source']);
  });

  test('avant de supprimer : votes et liens comptés', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    db.prepare("INSERT OR REPLACE INTO votes (oeuvre_id, total) VALUES ('smartphone', 3)").run();
    db.prepare("UPDATE oeuvres SET suite_de = 'smartphone' WHERE id = (SELECT id FROM oeuvres WHERE id <> 'smartphone' AND suite_de IS NULL LIMIT 1)").run();
    const attendu = db.prepare("SELECT COUNT(*) AS n FROM oeuvres WHERE suite_de = 'smartphone' OR mene_a LIKE '%\"smartphone\"%'").get().n;
    const reponse = await demander('GET', '/api/admin/oeuvres/smartphone/consequences', { cookie });
    assert.deepEqual(await reponse.json(), { votes: 3, liens: attendu });
    assert.ok(attendu >= 1);
    assert.equal((await demander('GET', '/api/admin/oeuvres/inconnue/consequences', { cookie })).status, 404);
  });

  test('fiche et photo d\'un seul envoi : tout passe, ou rien', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    const avant = lireOeuvre('smartphone');
    const corps = { ...avant, titre: 'Avec sa photo' };
    const refus = await demander('PUT', '/api/admin/oeuvres/smartphone', { cookie, corps: { ...corps, photo: { ...credits, source: 'http://pas-sur', contenu: JPEG } } });
    assert.equal(refus.status, 400);
    assert.ok((await refus.json()).champs['photo.source']);
    assert.equal(lireOeuvre('smartphone').titre, avant.titre);
    assert.deepEqual(lireOeuvre('smartphone').image, avant.image);

    const reponse = await demander('PUT', '/api/admin/oeuvres/smartphone', { cookie, corps: { ...corps, photo: { ...credits, alt: 'Nouvelle description', contenu: JPEG } } });
    assert.equal(reponse.status, 200);
    const apres = lireOeuvre('smartphone');
    assert.equal(apres.titre, 'Avec sa photo');
    assert.equal(apres.alt, 'Nouvelle description');
    assert.equal(apres.image.fichier, 'smartphone.jpg');
    assert.ok(existsSync(path.join(process.env.MUSEE_IMAGES, 'oeuvres', 'smartphone.jpg')));
    const derniere = await (await demander('GET', '/api/admin/oeuvres/smartphone/modification', { cookie })).json();
    assert.equal(derniere.identifiant, 'essai');
  });

  test('changer de salle plusieurs œuvres : toutes, ou aucune', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    const avant = lireOeuvre('smartphone').salle;
    const deplacer = (ids, salle) => demander('POST', '/api/admin/oeuvres-lot/salle', { cookie, corps: { ids, salle } });
    assert.equal((await deplacer(['smartphone', 'inconnue'], 'sante')).status, 404);
    assert.equal((await deplacer(['smartphone'], 'nulle-part')).status, 400);
    assert.equal((await deplacer([], 'sante')).status, 400);
    assert.equal(lireOeuvre('smartphone').salle, avant);
    assert.deepEqual(await (await deplacer(['smartphone'], 'sante')).json(), { deplacees: 1 });
    assert.equal(lireOeuvre('smartphone').salle, 'sante');
  });

  test('tableau : votes du jour comptés, connexions hors des modifications', async () => {
    const { demander, connecter } = await demarrer();
    const cookie = session();
    const lire = async () => (await demander('GET', '/api/admin/tableau', { cookie })).json();
    const avant = await lire();
    assert.equal((await demander('POST', '/api/votes', { corps: { oeuvreId: 'smartphone' } })).status, 201);
    await connecter('essai', motDePasse);
    const apres = await lire();
    assert.equal(apres.votes.jour, avant.votes.jour + 1);
    assert.equal(apres.votes.total, avant.votes.total + 1);
    assert.ok(apres.modifications.every((j) => !j.action.endsWith('connexion')));
    // Le compte du jour ne retient que la date et un nombre.
    assert.deepEqual(db.prepare('PRAGMA table_info(votes_jours)').all().map((c) => c.name), ['jour', 'total']);
  });

  test('une modification est enregistrée et notée au journal', async () => {
    const { demander } = await demarrer();
    const cookie = session();
    const reponse = await demander('PUT', '/api/admin/oeuvres/smartphone', { cookie, corps: { ...lireOeuvre('smartphone'), titre: 'Titre d\'essai' } });
    assert.equal(reponse.status, 200);
    assert.equal(lireOeuvre('smartphone').titre, 'Titre d\'essai');
    const { journal } = await (await demander('GET', '/api/admin/tableau', { cookie })).json();
    assert.equal(`${journal[0].action} ${journal[0].cible}`, 'œuvre modifiée smartphone');
  });
});
