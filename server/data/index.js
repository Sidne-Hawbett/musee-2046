import { readFileSync } from 'node:fs';

const lire = (fichier) =>
  JSON.parse(readFileSync(new URL(`./${fichier}`, import.meta.url), 'utf8'));

export const salles = lire('salles.json');

// Tri chronologique ; les œuvres « jamais » (sans année) vont à la fin.
export const oeuvres = lire('oeuvres.json').sort(
  (a, b) => (a.annee ?? 9999) - (b.annee ?? 9999),
);

export const idsOeuvres = new Set(oeuvres.map((o) => o.id));
