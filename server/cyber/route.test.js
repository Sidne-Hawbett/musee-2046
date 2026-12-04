import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { creerRouteurCyber, erreursCyber, verifierArchives } from '../routes/cyber.js';
import { creerJeton, sceller } from './coffre.js';

const SECRET = 'secret-de-test';
let serveur;
let base;

before(async () => {
  const archives = {
    niveaux: [
      { n: 1, message: 'XYZ', coffre: await sceller('un', { souvenir: 'A', oeuvres: [] }, 1000) },
      { n: 2, coffre: await sceller('deux', { souvenir: 'B', oeuvres: [] }, 1000) },
      { n: 3, coffre: await sceller('trois', { souvenir: 'C', oeuvres: [] }, 1000) },
    ],
  };
  const mission = { titre: 'T', niveaux: [{ n: 1 }, { n: 2 }, { n: 3 }] };
  const app = express();
  app.use(express.json({ limit: '1kb' }));
  app.use('/api/cyber', creerRouteurCyber({ mission, archives, secret: SECRET, limite: 1000, echecsMax: 1000 }), erreursCyber);
  await new Promise((ok) => { serveur = app.listen(0, ok); });
  base = `http://127.0.0.1:${serveur.address().port}/api/cyber`;
});
after(() => serveur.close());

const envoyer = (n, corps) => fetch(`${base}/niveaux/${n}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: typeof corps === 'string' ? corps : JSON.stringify(corps),
});

test('mission publique : énoncés et message, aucun coffre', async () => {
  const m = await (await fetch(`${base}/mission`)).json();
  assert.equal(m.niveaux[0].message, 'XYZ');
  assert.ok(!JSON.stringify(m).includes('coffre'));
});

test('parcours complet, jeton par jeton', async () => {
  const r1 = await (await envoyer(1, { reponse: ' UN ' })).json();
  assert.equal(r1.reussi, true);
  assert.equal(r1.dossier.souvenir, 'A');
  const r2 = await (await envoyer(2, { reponse: 'deux', jeton: r1.jeton })).json();
  assert.equal(r2.reussi, true);
  const r3 = await (await envoyer(3, { reponse: 'trois', jeton: r2.jeton })).json();
  assert.deepEqual([r3.reussi, r3.fin], [true, true]);
});

test('mauvaise réponse : échec, sans jeton', async () => {
  assert.deepEqual(await (await envoyer(1, { reponse: 'faux' })).json(), { reussi: false });
});

test('niveau sauté : 403', async () => {
  assert.equal((await envoyer(2, { reponse: 'deux' })).status, 403);
  // Le jeton du niveau 1 ne permet pas d'ouvrir le niveau 3.
  assert.equal((await envoyer(3, { reponse: 'trois', jeton: creerJeton(1, SECRET) })).status, 403);
});

test('jeton falsifié : 403', async () => {
  assert.equal((await envoyer(2, { reponse: 'deux', jeton: creerJeton(1, 'autre-secret') })).status, 403);
  assert.equal((await envoyer(2, { reponse: 'deux', jeton: '1.99999999999999.abc' })).status, 403);
});

test('requêtes invalides : 400', async () => {
  assert.equal((await envoyer(9, { reponse: 'x' })).status, 400);
  assert.equal((await envoyer('abc', { reponse: 'x' })).status, 400);
  assert.equal((await envoyer(1, { reponse: '' })).status, 400);
  assert.equal((await envoyer(1, { reponse: 'x'.repeat(101) })).status, 400);
  assert.equal((await envoyer(1, { reponse: 'un', role: 'admin' })).status, 400);
  assert.equal((await envoyer(1, ['un'])).status, 400);
  assert.equal((await envoyer(1, '{pas du json')).status, 400);
});

test('caractères de contrôle refusés : 400', async () => {
  assert.equal((await envoyer(1, { reponse: 'un\u0000' })).status, 400);
  assert.equal((await envoyer(1, { reponse: 'un\n' })).status, 400);
});

test('jeton d\'une autre version des archives : 403', async () => {
  const r1 = await (await envoyer(1, { reponse: 'un' })).json();
  const [, ...reste] = r1.jeton.split('-');
  // Même signature, autre version : la signature ne correspond plus.
  assert.equal((await envoyer(2, { reponse: 'deux', jeton: `000000000000-${reste.join('-')}` })).status, 403);
});

test('archives incomplètes : le routeur refuse de démarrer', () => {
  assert.throws(() => creerRouteurCyber({ mission: { niveaux: [] }, archives: { niveaux: [{ n: 2, coffre: {} }] }, secret: SECRET }));
  assert.equal(verifierArchives({ niveaux: [] }), false);
});

test('trop de calculs simultanés : 503', async () => {
  const app = express();
  app.use(express.json());
  const archives = { niveaux: [{ n: 1, coffre: await sceller('un', {}, 300000) }] };
  app.use('/c', creerRouteurCyber({ mission: { niveaux: [] }, archives, secret: SECRET, limite: 100, maxCalculs: 1 }));
  const s = await new Promise((ok) => { const x = app.listen(0, () => ok(x)); });
  const url = `http://127.0.0.1:${s.address().port}/c/niveaux/1`;
  const essai = () => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"reponse":"x"}' });
  const statuts = (await Promise.all([essai(), essai(), essai()])).map((r) => r.status).sort();
  assert.deepEqual(statuts, [200, 503, 503]);
  s.close();
});

test('limite d\'essais : 429', async () => {
  const app = express();
  app.use(express.json());
  const archives = { niveaux: [{ n: 1, coffre: await sceller('un', {}, 1000) }] };
  app.use('/c', creerRouteurCyber({ mission: { niveaux: [] }, archives, secret: SECRET, limite: 2 }));
  const s = await new Promise((ok) => { const x = app.listen(0, () => ok(x)); });
  const url = `http://127.0.0.1:${s.address().port}/c/niveaux/1`;
  const essai = () => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"reponse":"x"}' });
  await essai();
  await essai();
  assert.equal((await essai()).status, 429);
  s.close();
});

test('verrou progressif après plusieurs échecs, levé par le temps et par la bonne réponse', async () => {
  const app = express();
  app.use(express.json());
  const archives = { niveaux: [{ n: 1, coffre: await sceller('un', { souvenir: 'A' }, 1000) }] };
  let t = 0;
  app.use('/c', creerRouteurCyber({
    mission: { niveaux: [] }, archives, secret: SECRET, limite: 100, echecsMax: 2, pauseBase: 1000, maintenant: () => t,
  }));
  const s = await new Promise((ok) => { const x = app.listen(0, () => ok(x)); });
  const url = `http://127.0.0.1:${s.address().port}/c/niveaux/1`;
  const essai = (reponse) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reponse }) });
  assert.equal((await essai('x')).status, 200);
  assert.equal((await essai('x')).status, 200); // 2e échec : verrou de 1 s
  const bloque = await essai('un');
  assert.equal(bloque.status, 429);
  assert.equal(bloque.headers.get('retry-after'), '1');
  t = 1500; // le verrou est levé
  assert.equal((await essai('x')).status, 200); // 3e échec : verrou de 2 s
  t = 2600;
  assert.equal((await essai('un')).status, 429);
  t = 3600;
  assert.equal((await (await essai('un')).json()).reussi, true);
  assert.equal((await essai('x')).status, 200); // compteur remis à zéro par la réussite
  assert.equal((await essai('x')).status, 200);
  s.close();
});
