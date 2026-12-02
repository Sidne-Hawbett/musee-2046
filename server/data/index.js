import { readFileSync } from 'node:fs';

const lire = (fichier) =>
  JSON.parse(readFileSync(new URL(`./${fichier}`, import.meta.url), 'utf8'));

export const salles = lire('salles.json');

// La narration du Voyageur est séparée des fiches : le contenu reste modifiable sans toucher au code.
export const narration = lire('narration.json');

// Tri chronologique ; les œuvres « jamais » (sans année) vont à la fin.
export const oeuvres = lire('oeuvres.json')
  .map((o) => ({ ...o, narration: narration.oeuvres[o.id] ?? null }))
  .sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999));

export const idsOeuvres = new Set(oeuvres.map((o) => o.id));
