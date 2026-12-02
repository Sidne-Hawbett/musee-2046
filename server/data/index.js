import { readFileSync } from 'node:fs';

// Lecture des fichiers de contenu, utilisée pour remplir la base SQLite au démarrage (../db.js).
const lire = (fichier) =>
  JSON.parse(readFileSync(new URL(`./${fichier}`, import.meta.url), 'utf8'));

export const salles = lire('salles.json');
export const epoques = lire('epoques.json');
export const annees = lire('annees.json');

// Introduction et mot de la fin du Voyageur ; le récit de chaque œuvre est dans sa fiche.
export const narration = lire('narration.json');

export const oeuvres = lire('oeuvres.json');
