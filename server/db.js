import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import { salles, oeuvres, narration, epoques, annees } from './data/index.js';

// SQLite est la référence du contenu : les fichiers JSON de data/ ne servent qu'à remplir la
// base la première fois. Ensuite, ce qui est modifié (espace admin) y reste. Pour repartir des
// fichiers : « npm run contenu -- --reinitialiser » ; pour y recopier la base : « npm run exporter ».
// Sur l'offre gratuite de Render le disque est effacé à chaque déploiement : la base repart
// alors des fichiers, votes à zéro.
// MUSEE_DB permet aux tests de travailler sur une base à part.
export const db = new Database(process.env.MUSEE_DB || fileURLToPath(new URL('./data/musee.db', import.meta.url)));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS votes (
    oeuvre_id TEXT PRIMARY KEY,
    total     INTEGER NOT NULL DEFAULT 0
  );
  -- Un simple compte par jour, pour l'espace admin : ni qui, ni quelle œuvre, ni à quelle heure.
  CREATE TABLE IF NOT EXISTS votes_jours (
    jour  TEXT PRIMARY KEY,
    total INTEGER NOT NULL DEFAULT 0
  )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS reperes (
      cle    TEXT PRIMARY KEY,
      valeur TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS annees (
      annee   INTEGER PRIMARY KEY,
      titre   TEXT NOT NULL,
      oeuvres TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS epoques (
      id       TEXT PRIMARY KEY,
      ordre    INTEGER NOT NULL,
      nom      TEXT NOT NULL,
      debut    INTEGER,
      fin      INTEGER,
      accroche TEXT NOT NULL,
      comprimee INTEGER NOT NULL,
      intro    TEXT,
      chiffres TEXT,
      narration TEXT,
      theme    TEXT NOT NULL,
      image    TEXT
    );
    CREATE TABLE IF NOT EXISTS salles (
      id          TEXT PRIMARY KEY,
      ordre       INTEGER NOT NULL,
      nom         TEXT NOT NULL,
      sous_titre  TEXT NOT NULL,
      description TEXT NOT NULL,
      emoji       TEXT NOT NULL,
      couleur     TEXT NOT NULL,
      speciale    INTEGER NOT NULL,
      image       TEXT
    );
    CREATE TABLE IF NOT EXISTS oeuvres (
      id          TEXT PRIMARY KEY,
      titre       TEXT NOT NULL,
      annee       INTEGER,
      salle       TEXT NOT NULL REFERENCES salles(id),
      type        TEXT NOT NULL,
      emoji       TEXT NOT NULL,
      alt         TEXT NOT NULL,
      texte       TEXT NOT NULL,
      facile      TEXT,
      origine2026 TEXT,
      sources     TEXT NOT NULL,
      visite      TEXT,
      narration   TEXT,
      suite_de    TEXT,
      mene_a      TEXT,
      image       TEXT
    );
`);

const remplir = db.transaction(() => {
  const ajouterEpoque = db.prepare(`
    INSERT INTO epoques (id, ordre, nom, debut, fin, accroche, comprimee, intro, chiffres, narration, theme, image)
    VALUES (@id, @ordre, @nom, @debut, @fin, @accroche, @comprimee, @intro, @chiffres, @narration, @theme, @image)
  `);
  const json = (x) => (x ? JSON.stringify(x) : null);
  const image = (x) => json(x.image);
  epoques.forEach((e, ordre) => ajouterEpoque.run({
    ...e,
    ordre,
    comprimee: e.comprimee ? 1 : 0,
    intro: e.intro ?? null,
    chiffres: json(e.chiffres),
    narration: e.narration ?? null,
    theme: JSON.stringify(e.theme),
    image: image(e),
  }));

  const ajouterAnnee = db.prepare('INSERT INTO annees (annee, titre, oeuvres) VALUES (@annee, @titre, @oeuvres)');
  for (const a of annees) ajouterAnnee.run({ ...a, oeuvres: JSON.stringify(a.oeuvres) });

  const ajouterSalle = db.prepare(`
    INSERT INTO salles (id, ordre, nom, sous_titre, description, emoji, couleur, speciale, image)
    VALUES (@id, @ordre, @nom, @sousTitre, @description, @emoji, @couleur, @speciale, @image)
  `);
  salles.forEach((s, ordre) => ajouterSalle.run({ ...s, ordre, speciale: s.speciale ? 1 : 0, image: image(s) }));

  const ajouterOeuvre = db.prepare(`
    INSERT INTO oeuvres (id, titre, annee, salle, type, emoji, alt, texte, facile, origine2026, sources, visite, narration, suite_de, mene_a, image)
    VALUES (@id, @titre, @annee, @salle, @type, @emoji, @alt, @texte, @facile, @origine2026, @sources, @visite, @narration, @suiteDe, @meneA, @image)
  `);
  for (const o of oeuvres) {
    ajouterOeuvre.run({
      ...o,
      annee: o.annee ?? null,
      facile: o.facile ?? null,
      origine2026: o.origine2026 ?? null,
      sources: JSON.stringify(o.sources),
      visite: o.visite ? JSON.stringify(o.visite) : null,
      narration: o.narration ?? null,
      suiteDe: o.suite_de ?? null,
      meneA: json(o.meneA),
      image: image(o),
    });
  }
  db.prepare("INSERT OR REPLACE INTO reperes (cle, valeur) VALUES ('contenu', ?)").run(new Date().toISOString());
});

// Premier démarrage seulement. Une base d'une version précédente, déjà remplie, est gardée
// telle quelle ; le repère évite de la recharger même si on la vide ensuite.
if (!db.prepare("SELECT 1 FROM reperes WHERE cle = 'contenu'").get()) {
  if (db.prepare('SELECT 1 FROM salles').get()) {
    db.prepare("INSERT INTO reperes (cle, valeur) VALUES ('contenu', ?)").run(new Date().toISOString());
  } else remplir();
}

// Remise à zéro voulue : le contenu revient à celui des fichiers JSON. Les votes restent.
export const reinitialiser = db.transaction(() => {
  db.exec('DELETE FROM oeuvres; DELETE FROM salles; DELETE FROM epoques; DELETE FROM annees;');
  remplir();
});

const SALLES = `
  SELECT s.id, s.nom, s.sous_titre AS sousTitre, s.description, s.emoji, s.couleur, s.speciale, s.image,
         (SELECT COUNT(*) FROM oeuvres o WHERE o.salle = s.id) AS nombreOeuvres
  FROM salles s ORDER BY s.ordre
`;
const COLONNES = 'id, titre, annee, salle, type, emoji, alt, texte, facile, origine2026, sources, visite, narration, suite_de, mene_a, image';
// Tri chronologique ; les œuvres « jamais » (sans année) vont à la fin, et à année égale
// l'ordre d'insertion (celui du fichier JSON) est conservé.
const TRI = 'ORDER BY annee IS NULL, annee, rowid';

const requetes = {
  epoques: db.prepare('SELECT id, nom, debut, fin, accroche, comprimee, intro, chiffres, narration, theme, image FROM epoques ORDER BY ordre'),
  annees: db.prepare('SELECT annee, titre, oeuvres FROM annees ORDER BY annee'),
  salles: db.prepare(SALLES),
  oeuvres: db.prepare(`SELECT ${COLONNES} FROM oeuvres ${TRI}`),
  oeuvresDeSalle: db.prepare(`SELECT ${COLONNES} FROM oeuvres WHERE salle = ? ${TRI}`),
  oeuvre: db.prepare(`SELECT ${COLONNES} FROM oeuvres WHERE id = ?`),
  existe: db.prepare('SELECT 1 FROM oeuvres WHERE id = ?'),
  votes: db.prepare('SELECT oeuvre_id AS oeuvreId, total FROM votes ORDER BY total DESC, oeuvre_id'),
  voter: db.prepare(
    'INSERT INTO votes (oeuvre_id, total) VALUES (?, 1) ON CONFLICT(oeuvre_id) DO UPDATE SET total = total + 1',
  ),
  voterCeJour: db.prepare(
    'INSERT INTO votes_jours (jour, total) VALUES (?, 1) ON CONFLICT(jour) DO UPDATE SET total = total + 1',
  ),
  votesDuJour: db.prepare('SELECT total FROM votes_jours WHERE jour = ?'),
};

// La date d'aujourd'hui à l'heure du serveur, « 2026-12-03 ».
const aujourdhui = () => new Date().toLocaleDateString('sv-SE');

// Une ligne de la table redevient l'objet JSON servi par l'API.
function versOeuvre({ sources, visite, narration: recit, suite_de: suiteDe, mene_a: meneA, image, ...ligne }) {
  return {
    ...ligne,
    ...(suiteDe ? { suiteDe } : {}),
    ...(meneA ? { meneA: JSON.parse(meneA) } : {}),
    sources: JSON.parse(sources),
    ...(visite ? { visite: JSON.parse(visite) } : {}),
    narration: recit,
    ...(image ? { image: JSON.parse(image) } : {}),
  };
}

const avecImage = ({ image, ...ligne }) => (image ? { ...ligne, image: JSON.parse(image) } : ligne);

export const lireEpoques = () =>
  requetes.epoques.all().map(({ comprimee, chiffres, theme, ...e }) => avecImage({
    ...e,
    comprimee: Boolean(comprimee),
    chiffres: chiffres ? JSON.parse(chiffres) : [],
    theme: JSON.parse(theme),
  }));

export const lireAnnees = () =>
  requetes.annees.all().map((a) => ({ ...a, oeuvres: JSON.parse(a.oeuvres) }));

export const lireSalles = () =>
  requetes.salles.all().map((s) => avecImage({ ...s, speciale: Boolean(s.speciale) }));

export const lireOeuvres = (salle) =>
  (salle === undefined ? requetes.oeuvres.all() : requetes.oeuvresDeSalle.all(salle)).map(versOeuvre);

export function lireOeuvre(id) {
  const ligne = requetes.oeuvre.get(id);
  return ligne ? versOeuvre(ligne) : null;
}

export const oeuvreExiste = (id) => Boolean(requetes.existe.get(id));

// Récit d'introduction et mot de la fin du Voyageur.
export const lireRecit = () => ({ intro: narration.intro, fin: narration.fin, journal: narration.journal ?? [] });

export const lireVotes = () => requetes.votes.all();
export const ajouterVote = db.transaction((id) => {
  requetes.voter.run(id);
  requetes.voterCeJour.run(aujourdhui());
});
export const lireVotesDuJour = () => requetes.votesDuJour.get(aujourdhui())?.total ?? 0;
