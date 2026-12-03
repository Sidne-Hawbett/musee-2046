// Importe le contenu préparé dans contenu/ vers le musée :  npm run contenu
//
// - construit server/data/oeuvres.json à partir de toutes les propositions ;
// - fusionne les époques et les titres d'années dans server/data/{epoques,annees}.json ;
// - copie les photos dans client/public/images/{oeuvres,epoques,salles}/ et recopie leurs
//   crédits ; au-delà de 400 Ko, seule la copie est recompressée (sous Windows) ;
// - n'écrit jamais dans contenu/, et peut être relancé autant de fois qu'on veut ;
// - ne touche pas une photo remplacée à la main (sauf avec « npm run contenu -- --forcer »).
//
// Pour les œuvres venues de contenu/, c'est contenu/ qui fait foi : corrigez les textes là-bas.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const CONTENU = path.join(RACINE, 'contenu');
const IMAGES = path.join(RACINE, 'client', 'public', 'images');
const DONNEES = path.join(RACINE, 'server', 'data');
// Empreintes des fichiers importés : elles distinguent une mise à jour de contenu/ d'une
// photo que vous avez remplacée vous-même.
const REGISTRE = path.join(RACINE, 'scripts', 'photos-importees.json');
const POIDS_MAX = 400 * 1024;
const forcer = process.argv.includes('--forcer');

// Réglages propres à l'interface pour les époques que contenu/ ajoute au musée.
const NOUVELLES_EPOQUES = {
  origines: {
    nom: 'Les origines',
    // Segment « comprimé » du cadran : on ne s'arrête qu'aux années qui ont une œuvre.
    comprimee: true,
    theme: {
      mode: 'clair', fond: '#f2ece0', 'fond-2': '#fbf7ee', texte: '#2a2118', 'texte-doux': '#5b4d3c',
      accent: '#7a4a1e', 'accent-texte': '#ffffff', ligne: '#c9b99d', nuit: '#1f1710', 'nuit-accent': '#e6c692', texture: 'grain',
    },
  },
};

const empreinte = (octets) => createHash('sha256').update(octets).digest('hex');
const jpegComplet = (o) => o.length > 4 && o[0] === 0xff && o[1] === 0xd8 && o.subarray(-64).includes(Buffer.from([0xff, 0xd9]));

function lire(fichier, defaut) {
  if (!existsSync(fichier)) return defaut;
  try {
    return JSON.parse(readFileSync(fichier, 'utf8'));
  } catch (erreur) {
    console.error(`! ${path.relative(RACINE, fichier)} illisible : ${erreur.message}`);
    process.exit(1);
  }
}

function exiger(fichier) {
  const valeur = lire(fichier, null);
  if (!valeur) {
    console.error(`${path.relative(RACINE, fichier)} introuvable : import annulé.`);
    process.exit(1);
  }
  return valeur;
}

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

function enregistrer(fichier, valeur) {
  const avant = existsSync(fichier) ? readFileSync(fichier, 'utf8') : '';
  const fin = avant.includes('\r\n') ? '\r\n' : '\n';
  const apres = `${ecrireJson(valeur)}\n`.replace(/\n/g, fin);
  if (apres !== avant) writeFileSync(fichier, apres);
}

// --- Photos ---------------------------------------------------------------------
const registre = lire(REGISTRE, {});
const bilan = { copiees: 0, inchangees: 0, allegees: 0, lourdes: [], gardees: [], manquantes: [] };

// Recompression avec les outils de Windows (System.Drawing) : rien à installer. La qualité
// baisse par paliers, puis la taille, jusqu'à passer sous la limite.
const COMPRESSEUR = `
Add-Type -AssemblyName System.Drawing
$image = [System.Drawing.Image]::FromFile($env:ENTREE)
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$echelle = [Math]::Min(1.0, 2000 / $image.Width)
foreach ($essai in 1..6) {
  $l = [int]($image.Width * $echelle); $h = [int]($image.Height * $echelle)
  $copie = New-Object System.Drawing.Bitmap $l, $h
  $dessin = [System.Drawing.Graphics]::FromImage($copie)
  $dessin.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $dessin.DrawImage($image, 0, 0, $l, $h)
  $dessin.Dispose()
  foreach ($qualite in 82, 74, 66) {
    $reglages = New-Object System.Drawing.Imaging.EncoderParameters 1
    $reglages.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$qualite)
    $copie.Save($env:SORTIE, $codec, $reglages)
    if ((Get-Item -LiteralPath $env:SORTIE).Length -le [long]$env:LIMITE) { break }
  }
  $copie.Dispose()
  if ((Get-Item -LiteralPath $env:SORTIE).Length -le [long]$env:LIMITE) { break }
  $echelle = $echelle * 0.85
}
$image.Dispose()
`;

function alleger(source, cible) {
  if (process.platform !== 'win32') return false;
  try {
    execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', COMPRESSEUR], {
      env: { ...process.env, ENTREE: source, SORTIE: cible, LIMITE: String(POIDS_MAX) },
      stdio: 'ignore',
    });
    return statSync(cible).size <= POIDS_MAX;
  } catch {
    return false;
  }
}

// Copie une photo ; renvoie vrai si le fichier du musée vient bien de contenu/.
function copier(source, dossier, nom) {
  const cle = `${dossier}/${nom}`;
  if (!existsSync(source)) {
    bilan.manquantes.push(cle);
    return false;
  }
  const octets = readFileSync(source);
  if (!jpegComplet(octets)) {
    console.warn(`! ${path.relative(RACINE, source)} incomplet ou pas un JPEG : ignoré.`);
    return false;
  }
  const cible = path.join(IMAGES, dossier, nom);
  // Le registre retient l'empreinte de l'original et celle de la copie (elles diffèrent
  // quand la copie a été allégée).
  const connu = typeof registre[cle] === 'string' ? { origine: registre[cle], copie: registre[cle] } : registre[cle];
  const origine = empreinte(octets);
  const lourde = octets.length > POIDS_MAX;
  if (existsSync(cible)) {
    const actuelle = empreinte(readFileSync(cible));
    const aJour = connu?.origine === origine && connu.copie === actuelle && !(lourde && actuelle === origine);
    if (aJour || (!lourde && actuelle === origine)) {
      registre[cle] = { origine, copie: actuelle };
      bilan.inchangees += 1;
      return true;
    }
    if (actuelle !== connu?.copie && actuelle !== origine && !forcer) {
      bilan.gardees.push(cle);
      return false;
    }
  }
  mkdirSync(path.dirname(cible), { recursive: true });
  if (lourde && alleger(source, cible)) bilan.allegees += 1;
  else {
    writeFileSync(cible, octets);
    if (lourde) bilan.lourdes.push(cle);
  }
  registre[cle] = { origine, copie: empreinte(readFileSync(cible)) };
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

const propositions = exiger(path.join(CONTENU, 'propositions.json'));
const epoquesContenu = exiger(path.join(CONTENU, 'epoques.json'));
const anneesContenu = exiger(path.join(CONTENU, 'annees.json'));
const sallesContenu = exiger(path.join(CONTENU, 'salles.json'));
const oeuvresMusee = exiger(path.join(DONNEES, 'oeuvres.json'));
const salles = exiger(path.join(DONNEES, 'salles.json'));
const epoques = exiger(path.join(DONNEES, 'epoques.json'));
const narration = exiger(path.join(DONNEES, 'narration.json'));

const identifiantsSalles = new Set(salles.map((s) => s.id));
const refus = propositions.filter((p) => !/^[a-z0-9-]{1,60}$/.test(p.id ?? '') || !identifiantsSalles.has(p.salle));
if (refus.length) {
  console.error(`Identifiant ou salle non reconnus : ${refus.map((p) => p.id).join(', ')}. Import annulé.`);
  process.exit(1);
}

// --- Cadrage ----------------------------------------------------------------------
// Les cadres sont au format 4/3 : une photo haute y perd surtout du ciel ou du sol, mais on
// remonte le cadrage pour ne pas couper les têtes.
const CADRAGES = { 'premiers-pas-sur-la-lune': '50% 0%' };

function dimensions(fichier) {
  const o = readFileSync(fichier);
  for (let i = 2; i + 9 < o.length && o[i] === 0xff;) {
    const marque = o[i + 1];
    if (marque >= 0xc0 && marque <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marque)) {
      return { hauteur: o.readUInt16BE(i + 5), largeur: o.readUInt16BE(i + 7) };
    }
    i += 2 + o.readUInt16BE(i + 2);
  }
  return null;
}

function cadrage(id, nom) {
  if (CADRAGES[id]) return CADRAGES[id];
  const d = dimensions(path.join(IMAGES, 'oeuvres', nom));
  return d && d.hauteur > d.largeur * 0.9 ? '50% 20%' : undefined;
}

// --- Œuvres ---------------------------------------------------------------------
function importer(p) {
  const ancienne = oeuvresMusee.find((o) => o.id === p.id);
  const { statut, image, narration: recit, visite, ...fiche } = p;
  const nom = `${p.id}.jpg`;
  const oeuvre = { ...fiche, origine2026: p.origine2026 ?? null };
  const guide = ancienne?.visite ?? visite;
  if (guide) oeuvre.visite = guide;
  // Le récit du Voyageur : celui de la proposition, sinon celui que le musée avait déjà.
  const voix = recit ?? ancienne?.narration ?? narration.oeuvres?.[p.id];
  if (voix) oeuvre.narration = voix;
  if (image && copier(path.join(CONTENU, 'images', path.basename(image.fichier || nom)), 'oeuvres', nom)) {
    // Un cadrage déjà réglé dans oeuvres.json est conservé.
    const reglage = ancienne?.image?.cadrage ?? cadrage(p.id, nom);
    oeuvre.image = { ...champImage(image, nom), ...(reglage ? { cadrage: reglage } : {}) };
    // Le texte de remplacement de l'œuvre décrit la photo.
    if (image.alt) oeuvre.alt = image.alt;
  } else if (ancienne?.image) {
    oeuvre.image = ancienne.image;
    oeuvre.alt = ancienne.alt;
  }
  return oeuvre;
}

// L'ordre du fichier départage les œuvres d'une même année : celles déjà au musée gardent leur
// place, les nouvelles suivent, puis le tout est rangé par année (« jamais » à la fin).
const rang = new Map(oeuvresMusee.map((o, i) => [o.id, i]));
const oeuvres = [
  ...propositions.map(importer),
  ...oeuvresMusee.filter((o) => !propositions.some((p) => p.id === o.id)),
].sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || (rang.get(a.id) ?? 9999) - (rang.get(b.id) ?? 9999));
enregistrer(path.join(DONNEES, 'oeuvres.json'), oeuvres);

// Les récits des œuvres vivent désormais dans leurs fiches.
enregistrer(path.join(DONNEES, 'narration.json'), { intro: narration.intro, fin: narration.fin, journal: narration.journal });

// --- Époques ----------------------------------------------------------------------
const fusion = epoquesContenu.map((c) => {
  const actuelle = epoques.find((e) => e.id === c.id) ?? { id: c.id, ...NOUVELLES_EPOQUES[c.id] };
  if (!actuelle.theme) {
    console.error(`Époque ${c.id} inconnue : décrivez-la dans scripts/importer-contenu.js.`);
    process.exit(1);
  }
  const e = { ...actuelle, accroche: c.accroche, intro: c.intro, chiffres: c.chiffres, narration: c.narration };
  if (c.id === 'origines') {
    const anciennes = oeuvres.filter((o) => o.annee && o.annee < 2006).map((o) => o.annee);
    e.debut = Math.min(...anciennes);
    e.fin = 2005;
  } else if (!('debut' in e)) e.debut = e.fin = null;
  const nom = `${c.id}.jpg`;
  if (copier(path.join(CONTENU, 'epoques', path.basename(c.fichier || nom)), 'epoques', nom)) e.image = champImage(c, nom);
  const { id, nom: titre, debut, fin, ...reste } = e;
  return { id, nom: titre, debut, fin, ...reste };
});
fusion.sort((a, b) => (a.debut ?? 9999) - (b.debut ?? 9999));
enregistrer(path.join(DONNEES, 'epoques.json'), fusion);

// --- Années ----------------------------------------------------------------------
enregistrer(
  path.join(DONNEES, 'annees.json'),
  anneesContenu.map(({ annee, titre, oeuvres: liste }) => ({ annee, titre, oeuvres: liste })).sort((a, b) => a.annee - b.annee),
);

// --- Salles -----------------------------------------------------------------------
for (const salle of salles) {
  const credit = sallesContenu.find((x) => x.id === salle.id);
  const nom = `${salle.id}.jpg`;
  if (!copier(path.join(CONTENU, 'salles', path.basename(credit?.fichier || nom)), 'salles', nom)) continue;
  if (credit) salle.image = champImage(credit, nom);
}
enregistrer(path.join(DONNEES, 'salles.json'), salles);
enregistrer(REGISTRE, Object.fromEntries(Object.entries(registre).sort()));

// --- Bilan ------------------------------------------------------------------------
console.log(`Œuvres : ${oeuvres.length} · époques : ${fusion.length} · années : ${anneesContenu.length}`);
console.log(`Photos copiées : ${bilan.copiees} (dont allégées : ${bilan.allegees}) · déjà à jour : ${bilan.inchangees}`);
if (bilan.lourdes.length) console.log(`Copiées sans pouvoir les alléger (plus de 400 Ko) : ${bilan.lourdes.join(', ')}`);
if (bilan.gardees.length) console.log(`Remplacées à la main, conservées : ${bilan.gardees.join(', ')}`);
if (bilan.manquantes.length) console.log(`Absentes de contenu/ : ${bilan.manquantes.join(', ')}`);
const muettes = oeuvres.filter((o) => !o.narration).map((o) => o.id);
if (muettes.length) console.log(`Sans récit du Voyageur : ${muettes.join(', ')}`);
console.log('Relancez le serveur (npm start) pour recharger le contenu.');
