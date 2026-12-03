import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// Même présentation que les fichiers écrits à la main : « sources » et « visite » sur une ligne.
function ecrireJson(valeur, retrait = '', cle = '') {
  if (valeur === null || typeof valeur !== 'object') return JSON.stringify(valeur);
  const liste = Array.isArray(valeur);
  const entrees = liste ? valeur.map((v) => [cle, v]) : Object.entries(valeur);
  if (!entrees.length) return liste ? '[]' : '{}';
  if (!liste && (cle === 'sources' || cle === 'visite' || cle === 'source')) {
    return `{ ${entrees.map(([k, v]) => `${JSON.stringify(k)}: ${ecrireJson(v, retrait, k)}`).join(', ')} }`;
  }
  if (liste && cle === 'oeuvres' && valeur.every((v) => typeof v === 'string')) {
    return `[${valeur.map((v) => JSON.stringify(v)).join(', ')}]`;
  }
  const plus = `${retrait}  `;
  const lignes = entrees.map(([k, v]) => `${plus}${liste ? '' : `${JSON.stringify(k)}: `}${ecrireJson(v, plus, k)}`);
  return `${liste ? '[' : '{'}\n${lignes.join(',\n')}\n${retrait}${liste ? ']' : '}'}`;
}

export function enregistrer(fichier, valeur) {
  const avant = existsSync(fichier) ? readFileSync(fichier, 'utf8') : '';
  const fin = avant.includes('\r\n') ? '\r\n' : '\n';
  const apres = `${ecrireJson(valeur)}\n`.replace(/\n/g, fin);
  if (apres !== avant) writeFileSync(fichier, apres);
}
