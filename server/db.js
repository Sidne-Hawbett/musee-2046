import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import { salles, oeuvres, narration, epoques } from './data/index.js';

// SQLite est le magasin de données du musée. Les fichiers JSON de data/ restent la source de
// vérité du contenu : les tables « salles » et « oeuvres » sont reconstruites à chaque
// démarrage. Seuls les votes sont conservés d'un démarrage à l'autre.
// Sur l'offre gratuite de Render le disque est effacé à chaque déploiement : les votes
// repartent alors de zéro, ce qui est acceptable pour la Nuit de l'Info.
const db = new Database(fileURLToPath(new URL('./data/musee.db', import.meta.url)));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS votes (
    oeuvre_id TEXT PRIMARY KEY,
    total     INTEGER NOT NULL DEFAULT 0
  )
`);

const reconstruire = db.transaction(() => {
  db.exec(`
    DROP TABLE IF EXISTS oeuvres;
    DROP TABLE IF EXISTS salles;
    DROP TABLE IF EXISTS epoques;
    CREATE TABLE epoques (
      id       TEXT PRIMARY KEY,
      ordre    INTEGER NOT NULL,
      nom      TEXT NOT NULL,
      debut    INTEGER,
      fin      INTEGER,
      accroche TEXT NOT NULL,
      theme    TEXT NOT NULL,
      image    TEXT
    );
    CREATE TABLE salles (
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
    CREATE TABLE oeuvres (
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
      image       TEXT
    );
  `);

  const ajouterEpoque = db.prepare(`
    INSERT INTO epoques (id, ordre, nom, debut, fin, accroche, theme, image)
    VALUES (@id, @ordre, @nom, @debut, @fin, @accroche, @theme, @image)
  `);
  const image = (x) => (x.image ? JSON.stringify(x.image) : null);
  epoques.forEach((e, ordre) => ajouterEpoque.run({ ...e, ordre, theme: JSON.stringify(e.theme), image: image(e) }));

  const ajouterSalle = db.prepare(`
    INSERT INTO salles (id, ordre, nom, sous_titre, description, emoji, couleur, speciale, image)
    VALUES (@id, @ordre, @nom, @sousTitre, @description, @emoji, @couleur, @speciale, @image)
  `);
  salles.forEach((s, ordre) => ajouterSalle.run({ ...s, ordre, speciale: s.speciale ? 1 : 0, image: image(s) }));

  const ajouterOeuvre = db.prepare(`
    INSERT INTO oeuvres (id, titre, annee, salle, type, emoji, alt, texte, facile, origine2026, sources, visite, narration, image)
    VALUES (@id, @titre, @annee, @salle, @type, @emoji, @alt, @texte, @facile, @origine2026, @sources, @visite, @narration, @image)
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
      image: o.image ? JSON.stringify(o.image) : null,
    });
  }
});
reconstruire();

const SALLES = `
  SELECT s.id, s.nom, s.sous_titre AS sousTitre, s.description, s.emoji, s.couleur, s.speciale, s.image,
         (SELECT COUNT(*) FROM oeuvres o WHERE o.salle = s.id) AS nombreOeuvres
  FROM salles s ORDER BY s.ordre
`;
const COLONNES = 'id, titre, annee, salle, type, emoji, alt, texte, facile, origine2026, sources, visite, narration, image';
// Tri chronologique ; les œuvres « jamais » (sans année) vont à la fin, et à année égale
// l'ordre d'insertion (celui du fichier JSON) est conservé.
const TRI = 'ORDER BY annee IS NULL, annee, rowid';

const requetes = {
  epoques: db.prepare('SELECT id, nom, debut, fin, accroche, theme, image FROM epoques ORDER BY ordre'),
  salles: db.prepare(SALLES),
  oeuvres: db.prepare(`SELECT ${COLONNES} FROM oeuvres ${TRI}`),
  oeuvresDeSalle: db.prepare(`SELECT ${COLONNES} FROM oeuvres WHERE salle = ? ${TRI}`),
  oeuvre: db.prepare(`SELECT ${COLONNES} FROM oeuvres WHERE id = ?`),
  existe: db.prepare('SELECT 1 FROM oeuvres WHERE id = ?'),
  votes: db.prepare('SELECT oeuvre_id AS oeuvreId, total FROM votes ORDER BY total DESC, oeuvre_id'),
  voter: db.prepare(
    'INSERT INTO votes (oeuvre_id, total) VALUES (?, 1) ON CONFLICT(oeuvre_id) DO UPDATE SET total = total + 1',
  ),
};

// Une ligne de la table redevient l'objet JSON servi par l'API.
function versOeuvre({ sources, visite, narration: recit, image, ...ligne }) {
  return {
    ...ligne,
    sources: JSON.parse(sources),
    ...(visite ? { visite: JSON.parse(visite) } : {}),
    narration: recit,
    ...(image ? { image: JSON.parse(image) } : {}),
  };
}

const avecImage = ({ image, ...ligne }) => (image ? { ...ligne, image: JSON.parse(image) } : ligne);

export const lireEpoques = () =>
  requetes.epoques.all().map((e) => avecImage({ ...e, theme: JSON.parse(e.theme) }));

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
export const lireRecit = () => ({ intro: narration.intro, fin: narration.fin });

export const lireVotes = () => requetes.votes.all();
export const ajouterVote = (id) => requetes.voter.run(id);
