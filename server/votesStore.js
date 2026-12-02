import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

// Stockage des votes : SQLite (better-sqlite3) si disponible, sinon mémoire.
// Sur l'offre gratuite de Render le disque est effacé à chaque déploiement :
// les votes repartent de zéro, ce qui est acceptable pour la Nuit de l'Info.
let ajouter;
let lire;

try {
  const Database = require('better-sqlite3');
  const db = new Database(fileURLToPath(new URL('./data/votes.db', import.meta.url)));
  db.pragma('journal_mode = WAL');
  db.exec(
    'CREATE TABLE IF NOT EXISTS votes (oeuvre_id TEXT PRIMARY KEY, total INTEGER NOT NULL DEFAULT 0)',
  );
  const insert = db.prepare(
    'INSERT INTO votes (oeuvre_id, total) VALUES (?, 1) ON CONFLICT(oeuvre_id) DO UPDATE SET total = total + 1',
  );
  const select = db.prepare('SELECT oeuvre_id AS oeuvreId, total FROM votes ORDER BY total DESC, oeuvre_id');
  ajouter = (id) => insert.run(id);
  lire = () => select.all();
  console.log('Votes : stockage SQLite');
} catch {
  const memoire = new Map();
  ajouter = (id) => memoire.set(id, (memoire.get(id) || 0) + 1);
  lire = () =>
    [...memoire.entries()]
      .map(([oeuvreId, total]) => ({ oeuvreId, total }))
      .sort((a, b) => b.total - a.total || a.oeuvreId.localeCompare(b.oeuvreId));
  console.log('Votes : stockage en mémoire (better-sqlite3 indisponible)');
}

export const ajouterVote = (id) => ajouter(id);
export const lireVotes = () => lire();
