import { readFileSync } from 'node:fs';

// Lecture des fichiers de contenu, utilisée pour remplir la base SQLite au démarrage (../db.js).
const lire = (fichier) =>
  JSON.parse(readFileSync(new URL(`./${fichier}`, import.meta.url), 'utf8'));

export const salles = lire('salles.json');
export const epoques = lire('epoques.json');

// La narration du Voyageur est séparée des fiches : le contenu reste modifiable sans toucher au code.
export const narration = lire('narration.json');

export const oeuvres = lire('oeuvres.json').map((o) => ({
  ...o,
  narration: narration.oeuvres[o.id] ?? null,
}));
