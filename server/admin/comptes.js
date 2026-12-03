// Le compte admin (le propriétaire du site, et lui seul) : tables, mot de passe, sessions et
// journal. Aucun visiteur n'a de compte.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from '../db.js';

export const LONGUEUR_MIN = 12;
export const LONGUEUR_MAX = 200;
export const DUREE_SESSION = 8 * 60 * 60 * 1000;
const IDENTIFIANT = /^[a-z0-9._-]{3,40}$/;

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id          INTEGER PRIMARY KEY,
    identifiant TEXT NOT NULL UNIQUE,
    hash        TEXT NOT NULL,
    sel         TEXT NOT NULL,
    cree_le     TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    jeton_hash TEXT PRIMARY KEY,
    admin_id   INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    expire_le  INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS journal (
    id       INTEGER PRIMARY KEY,
    admin_id INTEGER REFERENCES admins(id) ON DELETE SET NULL,
    action   TEXT NOT NULL,
    cible    TEXT NOT NULL,
    date     TEXT NOT NULL
  );
`);

const deriver = promisify(scrypt);
const COUT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const calculer = (motDePasse, sel) => deriver(motDePasse.normalize('NFKC'), sel, 64, COUT);

const requetes = {
  admins: db.prepare('SELECT COUNT(*) AS n FROM admins'),
  parNom: db.prepare('SELECT id, identifiant, hash, sel FROM admins WHERE identifiant = ?'),
  creer: db.prepare('INSERT INTO admins (identifiant, hash, sel, cree_le) VALUES (?, ?, ?, ?)'),
  changer: db.prepare('UPDATE admins SET hash = ?, sel = ? WHERE id = ?'),
  renommer: db.prepare('UPDATE admins SET identifiant = ? WHERE id = ?'),
  ouvrir: db.prepare('INSERT INTO sessions (jeton_hash, admin_id, expire_le) VALUES (?, ?, ?)'),
  session: db.prepare(`
    SELECT a.id, a.identifiant FROM sessions s JOIN admins a ON a.id = s.admin_id
    WHERE s.jeton_hash = ? AND s.expire_le > ?
  `),
  fermer: db.prepare('DELETE FROM sessions WHERE jeton_hash = ?'),
  fermerTout: db.prepare('DELETE FROM sessions WHERE admin_id = ?'),
  menage: db.prepare('DELETE FROM sessions WHERE expire_le <= ?'),
  noter: db.prepare('INSERT INTO journal (admin_id, action, cible, date) VALUES (?, ?, ?, ?)'),
  journal: db.prepare(`
    SELECT j.id, a.identifiant, j.action, j.cible, j.date
    FROM journal j LEFT JOIN admins a ON a.id = j.admin_id ORDER BY j.id DESC LIMIT ?
  `),
  modifications: db.prepare(`
    SELECT j.id, a.identifiant, j.action, j.cible, j.date FROM journal j LEFT JOIN admins a ON a.id = j.admin_id
    WHERE j.action NOT LIKE '%connexion' ORDER BY j.id DESC LIMIT ?
  `),
  derniere: db.prepare(`
    SELECT a.identifiant, j.action, j.date FROM journal j LEFT JOIN admins a ON a.id = j.admin_id
    WHERE (j.cible = ? AND j.action LIKE 'œuvre%') OR j.cible = ? ORDER BY j.id DESC LIMIT 1
  `),
};

export const nombreAdmins = () => requetes.admins.get().n;
export const trouverAdmin = (identifiant) => requetes.parNom.get(String(identifiant).trim().toLowerCase());

export function refusMotDePasse(motDePasse) {
  if (typeof motDePasse !== 'string' || motDePasse.length < LONGUEUR_MIN) return `Le mot de passe doit compter au moins ${LONGUEUR_MIN} caractères.`;
  if (motDePasse.length > LONGUEUR_MAX) return `Le mot de passe ne doit pas dépasser ${LONGUEUR_MAX} caractères.`;
  return null;
}

async function empreinte(motDePasse) {
  const refus = refusMotDePasse(motDePasse);
  if (refus) throw new Error(refus);
  const sel = randomBytes(16);
  return { hash: (await calculer(motDePasse, sel)).toString('hex'), sel: sel.toString('hex') };
}

export async function creerAdmin(identifiant, motDePasse) {
  const nom = String(identifiant).trim().toLowerCase();
  if (nombreAdmins()) throw new Error('Un compte admin existe déjà : « npm run admin:mot-de-passe » change son mot de passe.');
  if (!IDENTIFIANT.test(nom)) throw new Error('Identifiant : 3 à 40 caractères (lettres sans accent, chiffres, point, tiret).');
  const { hash, sel } = await empreinte(motDePasse);
  requetes.creer.run(nom, hash, sel, new Date().toISOString());
  return nom;
}

// Changer le mot de passe ferme toutes les sessions ouvertes.
export async function changerMotDePasse(identifiant, motDePasse) {
  const admin = trouverAdmin(identifiant);
  if (!admin) throw new Error('Aucun compte admin à ce nom.');
  const { hash, sel } = await empreinte(motDePasse);
  db.transaction(() => {
    requetes.changer.run(hash, sel, admin.id);
    requetes.fermerTout.run(admin.id);
  })();
}

// Page « Mon compte » : valeurs déjà vérifiées, « null » pour ce qui reste. Tout ou rien, journal
// compris ; un nouveau mot de passe ferme toutes les sessions.
export async function modifierCompte(admin, { identifiant, motDePasse }) {
  const secret = motDePasse === null ? null : await empreinte(motDePasse);
  db.transaction(() => {
    if (identifiant) {
      requetes.renommer.run(identifiant, admin.id);
      noter(admin.id, 'identifiant changé', identifiant);
    }
    if (secret) {
      requetes.changer.run(secret.hash, secret.sel, admin.id);
      requetes.fermerTout.run(admin.id);
      noter(admin.id, 'mot de passe changé', identifiant ?? admin.identifiant);
    }
  })();
}

// Un identifiant inconnu coûte le même calcul qu'un mauvais mot de passe : le temps de
// réponse ne dit pas lequel des deux est faux.
const FACTICE = { hash: randomBytes(64).toString('hex'), sel: randomBytes(16).toString('hex') };

export async function verifierConnexion(identifiant, motDePasse) {
  const admin = trouverAdmin(identifiant);
  const { hash, sel } = admin ?? FACTICE;
  const calcule = await calculer(motDePasse, Buffer.from(sel, 'hex'));
  const juste = timingSafeEqual(calcule, Buffer.from(hash, 'hex'));
  return admin && juste ? { id: admin.id, identifiant: admin.identifiant } : null;
}

// Le jeton ne vit que dans le cookie : la base n'en garde que l'empreinte.
const sha256 = (texte) => createHash('sha256').update(texte).digest('hex');

export function ouvrirSession(adminId) {
  nettoyerSessions();
  const jeton = randomBytes(32).toString('base64url');
  requetes.ouvrir.run(sha256(jeton), adminId, Date.now() + DUREE_SESSION);
  return jeton;
}
export const lireSession = (jeton) => (jeton ? requetes.session.get(sha256(jeton), Date.now()) ?? null : null);
export const fermerSession = (jeton) => jeton && requetes.fermer.run(sha256(jeton));
export function nettoyerSessions() {
  requetes.menage.run(Date.now());
}
nettoyerSessions();

export const noter = (adminId, action, cible) => requetes.noter.run(adminId, action, cible, new Date().toISOString());
export const lireJournal = (nombre = 20) => requetes.journal.all(nombre);
// Le journal sans les connexions et déconnexions.
export const lireModifications = (nombre = 10) => requetes.modifications.all(nombre);
// La dernière fois qu'une fiche ou sa photo a changé : date et auteur, ou rien.
export const derniereModification = (oeuvreId) => requetes.derniere.get(oeuvreId, `oeuvres/${oeuvreId}`) ?? null;
