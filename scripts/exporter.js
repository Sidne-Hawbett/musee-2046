// Recopie la base dans les fichiers JSON :  npm run exporter
// (ou « npm run exporter -- dossier » pour écrire ailleurs). On garde ainsi dans git ce qui a
// été modifié dans l'espace admin. L'introduction du Voyageur (narration.json) n'est pas en base.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireAnnees, lireEpoques, lireOeuvres, lireSalles } from '../server/db.js';
import { enregistrer } from './json.js';

const DONNEES = fileURLToPath(new URL('../server/data/', import.meta.url));
const SORTIE = process.argv[2] ? path.resolve(process.argv[2]) : DONNEES;

const vide = (v) => v === null || v === undefined || v === false || (Array.isArray(v) && !v.length);

// On garde la présentation des fichiers : mêmes clés, dans le même ordre ; une valeur vide
// n'ajoute pas de clé qui n'y était pas.
function ecrire(fichier, elements, cle) {
  const source = path.join(DONNEES, fichier);
  const anciens = new Map((existsSync(source) ? JSON.parse(readFileSync(source, 'utf8')) : []).map((a) => [a[cle], a]));
  const valeurs = elements.map((element) => {
    const ancien = anciens.get(element[cle]) ?? [...anciens.values()][0] ?? {};
    const connu = anciens.has(element[cle]);
    const cles = [...new Set([...Object.keys(ancien).filter((k) => k in element), ...Object.keys(element)])];
    return Object.fromEntries(cles
      .filter((k) => element[k] !== undefined && (!vide(element[k]) || (connu && k in ancien)))
      .map((k) => [k, element[k]]));
  });
  // L'ordre du fichier est conservé ; les nouveautés vont à la fin.
  const rang = new Map([...anciens.keys()].map((k, i) => [k, i]));
  if (cle === 'id' && fichier === 'oeuvres.json') {
    valeurs.sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || (rang.get(a.id) ?? 9999) - (rang.get(b.id) ?? 9999));
  }
  const cible = path.join(SORTIE, fichier);
  enregistrer(cible, valeurs);
}

mkdirSync(SORTIE, { recursive: true });
const oeuvres = lireOeuvres().map(({ suiteDe, ...o }) => ({ ...o, ...(suiteDe ? { suite_de: suiteDe } : {}) }));
const salles = lireSalles().map(({ nombreOeuvres, ...s }) => s);
ecrire('oeuvres.json', oeuvres, 'id');
ecrire('salles.json', salles, 'id');
ecrire('epoques.json', lireEpoques(), 'id');
ecrire('annees.json', lireAnnees(), 'annee');
console.log(`Base exportée dans ${SORTIE} : ${oeuvres.length} œuvres, ${salles.length} salles.`);
