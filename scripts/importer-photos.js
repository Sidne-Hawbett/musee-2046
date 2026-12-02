// Importe les photos préparées dans contenu/ vers le musée :  npm run photos
//
// - copie les fichiers dans client/public/images/{oeuvres,epoques,salles}/ ;
// - recopie leur crédit (champ « image ») dans server/data/{oeuvres,epoques,salles}.json ;
// - n'écrit jamais dans contenu/, et peut être relancé autant de fois qu'on veut ;
// - ne touche pas une photo remplacée à la main (sauf avec « npm run photos -- --forcer »).
//
// Seules les œuvres déjà présentes dans oeuvres.json reçoivent une photo : les nouvelles
// propositions et les jalons d'avant 2006 attendent un choix.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const CONTENU = path.join(RACINE, 'contenu');
const IMAGES = path.join(RACINE, 'client', 'public', 'images');
const DONNEES = path.join(RACINE, 'server', 'data');
// Empreintes des fichiers importés : elles distinguent une mise à jour de contenu/ d'une
// photo que vous avez remplacée vous-même.
const REGISTRE = path.join(RACINE, 'scripts', 'photos-importees.json');
const STATUTS_IMPORTES = ['existante', 'a-remplacer'];
const forcer = process.argv.includes('--forcer');

const empreinte = (octets) => createHash('sha256').update(octets).digest('hex');
const jpegComplet = (o) => o.length > 4 && o[0] === 0xff && o[1] === 0xd8 && o.subarray(-64).includes(Buffer.from([0xff, 0xd9]));

function lire(fichier, defaut) {
  if (!existsSync(fichier)) return defaut;
  try {
    return JSON.parse(readFileSync(fichier, 'utf8'));
  } catch (erreur) {
    console.warn(`! ${path.relative(RACINE, fichier)} illisible (${erreur.message}) : ignoré.`);
    return defaut;
  }
}

// Même présentation que les fichiers écrits à la main : « sources » et « visite » sur une ligne.
function ecrireJson(valeur, retrait = '', cle = '') {
  if (valeur === null || typeof valeur !== 'object') return JSON.stringify(valeur);
  const liste = Array.isArray(valeur);
  const entrees = liste ? valeur.map((v) => [cle, v]) : Object.entries(valeur);
  if (!entrees.length) return liste ? '[]' : '{}';
  if (!liste && (cle === 'sources' || cle === 'visite')) {
    return `{ ${entrees.map(([k, v]) => `${JSON.stringify(k)}: ${ecrireJson(v, retrait, k)}`).join(', ')} }`;
  }
  const plus = `${retrait}  `;
  const lignes = entrees.map(([k, v]) => `${plus}${liste ? '' : `${JSON.stringify(k)}: `}${ecrireJson(v, plus, k)}`);
  return `${liste ? '[' : '{'}\n${lignes.join(',\n')}\n${retrait}${liste ? ']' : '}'}`;
}

function enregistrer(fichier, valeur) {
  const avant = existsSync(fichier) ? readFileSync(fichier, 'utf8') : '';
  const fin = avant.includes('\r\n') ? '\r\n' : '\n';
  const apres = `${ecrireJson(valeur)}\n`.replace(/\n/g, fin);
  if (apres !== avant) writeFileSync(fichier, apres);
  return apres !== avant;
}

const registre = lire(REGISTRE, {});
const bilan = { copiees: 0, inchangees: 0, gardees: [], manquantes: [] };

// Copie une photo ; renvoie vrai si le fichier du musée est bien celui de contenu/.
function copier(source, dossier, nom) {
  if (!existsSync(source)) {
    bilan.manquantes.push(`${dossier}/${nom}`);
    return false;
  }
  const octets = readFileSync(source);
  if (!jpegComplet(octets)) {
    console.warn(`! ${path.relative(RACINE, source)} incomplet ou pas un JPEG : ignoré.`);
    return false;
  }
  const cible = path.join(IMAGES, dossier, nom);
  const cle = `${dossier}/${nom}`;
  const nouvelle = empreinte(octets);
  if (existsSync(cible)) {
    const actuelle = empreinte(readFileSync(cible));
    if (actuelle === nouvelle) {
      registre[cle] = nouvelle;
      bilan.inchangees += 1;
      return true;
    }
    if (actuelle !== registre[cle] && !forcer) {
      bilan.gardees.push(cle);
      return false;
    }
  }
  mkdirSync(path.dirname(cible), { recursive: true });
  writeFileSync(cible, octets);
  registre[cle] = nouvelle;
  bilan.copiees += 1;
  return true;
}

const champImage = (p, nom) => Object.fromEntries(
  Object.entries({ fichier: nom, alt: p.alt, credit: p.credit, licence: p.licence, source: p.source })
    .filter(([, v]) => v),
);

if (!existsSync(CONTENU)) {
  console.error('Dossier contenu/ introuvable : rien à importer.');
  process.exit(1);
}

// --- Œuvres -------------------------------------------------------------------
const oeuvres = lire(path.join(DONNEES, 'oeuvres.json'), null);
if (!oeuvres) process.exit(1);
const propositions = lire(path.join(CONTENU, 'propositions.json'), []);
for (const oeuvre of oeuvres) {
  const p = propositions.find((x) => x.id === oeuvre.id && STATUTS_IMPORTES.includes(x.statut));
  if (!p?.image) continue;
  const nom = `${oeuvre.id}.jpg`;
  if (!copier(path.join(CONTENU, 'images', path.basename(p.image.fichier || nom)), 'oeuvres', nom)) continue;
  oeuvre.image = { ...champImage(p.image, nom), ...(oeuvre.image?.cadrage ? { cadrage: oeuvre.image.cadrage } : {}) };
  // Le texte de remplacement de l'œuvre décrit désormais la photo.
  if (p.image.alt) oeuvre.alt = p.image.alt;
}
enregistrer(path.join(DONNEES, 'oeuvres.json'), oeuvres);

// --- Époques et salles ----------------------------------------------------------
for (const dossier of ['epoques', 'salles']) {
  const elements = lire(path.join(DONNEES, `${dossier}.json`), null);
  if (!elements) continue;
  const credits = lire(path.join(CONTENU, `${dossier}.json`), []);
  for (const element of elements) {
    const credit = credits.find((x) => x.id === element.id);
    const nom = `${element.id}.jpg`;
    if (!copier(path.join(CONTENU, dossier, path.basename(credit?.fichier || nom)), dossier, nom)) continue;
    if (credit) element.image = champImage(credit, nom);
  }
  enregistrer(path.join(DONNEES, `${dossier}.json`), elements);
}

enregistrer(REGISTRE, Object.fromEntries(Object.entries(registre).sort()));

// --- Bilan ----------------------------------------------------------------------
console.log(`Photos copiées : ${bilan.copiees} · déjà à jour : ${bilan.inchangees}`);
if (bilan.gardees.length) console.log(`Remplacées à la main, conservées : ${bilan.gardees.join(', ')}`);
if (bilan.manquantes.length) console.log(`Absentes de contenu/ : ${bilan.manquantes.join(', ')}`);
const sansPhoto = oeuvres.filter((o) => !existsSync(path.join(IMAGES, 'oeuvres', path.basename(o.image?.fichier || `${o.id}.jpg`))));
console.log(sansPhoto.length ? `Œuvres sans photo (${sansPhoto.length}) : ${sansPhoto.map((o) => o.id).join(', ')}` : 'Toutes les œuvres du musée ont une photo.');
const enAttente = propositions.filter((p) => !oeuvres.some((o) => o.id === p.id));
if (enAttente.length) console.log(`Propositions non intégrées au musée (au choix) : ${enAttente.length}`);
console.log('Relancez le serveur (npm start) pour recharger les crédits.');
