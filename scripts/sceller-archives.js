// Scelle les coffres du Cyber Escape Challenge à partir de cyber-reponses.local.json
// (jamais versionné) et fabrique les fichiers des énigmes :
//   - server/data/cyber-archives.json : les dossiers chiffrés (AES-256-GCM) + le message Vigenère ;
//   - la photo au commentaire JPEG piégé (niveau 2) ;
//   - le faux journal d'accès de l'API (niveau 3).
// Usage : node scripts/sceller-archives.js
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sceller, vigenere } from '../server/cyber/coffre.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chemin = (relatif) => path.join(RACINE, relatif);
const lireJson = (relatif) => JSON.parse(readFileSync(chemin(relatif), 'utf8'));

let local;
try {
  local = lireJson('cyber-reponses.local.json');
} catch {
  console.error('cyber-reponses.local.json introuvable : copiez cyber-reponses.exemple.json et remplissez-le.');
  process.exit(1);
}
const oeuvres = lireJson('server/data/oeuvres.json');

// Œuvres débloquées par un dossier : une période (de, a) ou un type (« jamais »).
function oeuvresDu(d) {
  return oeuvres
    .filter((o) => (d.type ? o.type === d.type : o.annee >= d.de && o.annee <= d.a))
    .map((o) => o.id);
}

// Niveau 2 : insère un segment COM (commentaire JPEG, 0xFFFE) juste après SOI (0xFFD8).
function pieger(source, sortie, note) {
  const jpeg = readFileSync(chemin(source));
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error(`${source} n'est pas un JPEG`);
  const texte = Buffer.from(
    `Note perso, ne pas publier. Mot de passe du coffre 2, en Base64 : ${Buffer.from(note, 'utf8').toString('base64')}`,
    'latin1',
  );
  const entete = Buffer.from([0xff, 0xfe, 0, 0]);
  entete.writeUInt16BE(texte.length + 2, 2);
  mkdirSync(path.dirname(chemin(sortie)), { recursive: true });
  writeFileSync(chemin(sortie), Buffer.concat([jpeg.subarray(0, 2), entete, texte, jpeg.subarray(2)]));
}

// Niveau 3 : journal au format « combined » d'Apache, reproductible (graine fixe).
// Adresses des plages réservées à la documentation (RFC 5737) : aucune vraie personne.
function journal(sortie, pirate) {
  let graine = 2046;
  const hasard = () => ((graine = (graine * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const choisir = (liste) => liste[Math.floor(hasard() * liste.length)];
  const NAVIGATEURS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/151.0',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 30_1 like Mac OS X) Safari/619.1',
    'Mozilla/5.0 (X11; Linux x86_64) Chrome/162.0',
  ];
  const visiteurs = ['198.51.100.23', '198.51.100.140', '192.0.2.18', '203.0.113.9', '192.0.2.201'];
  const pages = [
    ['/', 200, 1180], ['/api/oeuvres', 200, 48211], ['/api/salles', 200, 2290], ['/api/epoques', 200, 1544],
    ['/api/oeuvres/alphafold', 200, 3120], ['/api/oeuvres/base-lunaire', 200, 2874], ['/frise', 200, 1180],
    ['/api/billets/1042', 200, 412], ['/images/oeuvres/alphago.jpg', 200, 182344], ['/api/votes', 200, 96],
  ];
  const lignes = [];
  let t = Date.UTC(2046, 0, 14, 2, 11, 0);
  const date = () => {
    const d = new Date(t);
    const mois = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getUTCDate())}/${mois}/${d.getUTCFullYear()}:${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} +0000`;
  };
  const ligne = (ip, methode, url, statut, taille, agent) =>
    lignes.push(`${ip} - - [${date()}] "${methode} ${url} HTTP/1.1" ${statut} ${taille} "-" "${agent}"`);

  let billet = 1001;
  for (let i = 0; i < 90; i++) {
    t += Math.floor(hasard() * 9000) + 500;
    const r = hasard();
    if (i > 20 && i < 80 && r < 0.45) {
      // Le pirate : un client automatisé qui incrémente l'identifiant du billet.
      const existe = billet % 7 !== 0;
      ligne(pirate, 'GET', `/api/billets/${billet}`, existe ? 200 : 404, existe ? 400 + (billet % 37) : 21, 'python-requests/2.42.0');
      billet++;
    } else if (r < 0.55) {
      // Leurre : un robot d'indexation, rapide mais sur des pages publiques.
      ligne('198.51.100.77', 'GET', `/oeuvres/${choisir(oeuvres).id}`, 200, 1180, 'MuseeBot/1.0 (+https://example.org/bot)');
    } else if (r < 0.6) {
      // Leurre : un visiteur qui vote trop vite et se fait limiter.
      ligne('192.0.2.66', 'POST', '/api/votes', choisir([201, 429]), 64, NAVIGATEURS[0]);
    } else {
      const [url, statut, taille] = choisir(pages);
      ligne(choisir(visiteurs), 'GET', url, statut, taille, choisir(NAVIGATEURS));
    }
  }
  mkdirSync(path.dirname(chemin(sortie)), { recursive: true });
  writeFileSync(chemin(sortie), `${lignes.join('\n')}\n`);
}

const niveaux = [];
for (const [i, niveau] of local.niveaux.entries()) {
  const n = i + 1;
  const sortie = { n };
  if (niveau.vigenere) sortie.message = vigenere(niveau.vigenere.message, niveau.vigenere.cle);
  if (niveau.photo) pieger(niveau.photo.source, niveau.photo.sortie, niveau.photo.note);
  if (niveau.journal) journal(niveau.journal.sortie, niveau.reponse);

  const { de, a, type, ...texte } = niveau.dossier;
  const dossier = { ...texte, oeuvres: oeuvresDu({ de, a, type }) };
  sortie.coffre = await sceller(niveau.reponse, dossier);
  niveaux.push(sortie);
  console.log(`Coffre ${n} scellé (${dossier.oeuvres.length} œuvres).`);
}

writeFileSync(chemin('server/data/cyber-archives.json'), `${JSON.stringify({ niveaux }, null, 2)}\n`);
console.log('Archives écrites dans server/data/cyber-archives.json.');
