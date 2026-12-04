import crypto from 'node:crypto';
import { promisify } from 'node:util';

// Cœur cryptographique du « Cyber Escape Challenge ».
// Aucune réponse n'est stockée, pas même hachée : la réponse EST la clé.
//   clé = PBKDF2-SHA256(réponse normalisée, sel du niveau)
//   dossier = AES-256-GCM(clé) ; une mauvaise réponse donne une mauvaise clé, et GCM refuse.

const pbkdf2 = promisify(crypto.pbkdf2);

export const ITERATIONS = 600_000; // recommandation OWASP pour PBKDF2-SHA256
const LONGUEUR_CLE = 32; // AES-256
const DUREE_JETON = 7 * 24 * 3600 * 1000; // une semaine pour finir la mission

// « Boussole », « BOUSSOLE » et «  boussole » sont la même réponse.
export function normaliser(reponse) {
  return String(reponse)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const b64 = (tampon) => tampon.toString('base64');
const deB64 = (texte) => Buffer.from(texte, 'base64');

function deriverCle(reponse, sel, iterations) {
  return pbkdf2(normaliser(reponse), sel, iterations, LONGUEUR_CLE, 'sha256');
}

// Utilisé par scripts/sceller-archives.js (et les tests), jamais par le serveur.
export async function sceller(reponse, objet, iterations = ITERATIONS) {
  const sel = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const cle = await deriverCle(reponse, sel, iterations);
  const chiffreur = crypto.createCipheriv('aes-256-gcm', cle, iv);
  const donnees = Buffer.concat([chiffreur.update(JSON.stringify(objet), 'utf8'), chiffreur.final()]);
  return {
    kdf: 'pbkdf2-sha256',
    iterations,
    sel: b64(sel),
    iv: b64(iv),
    donnees: b64(donnees),
    etiquette: b64(chiffreur.getAuthTag()),
  };
}

// Renvoie le dossier en clair, ou null si la réponse est fausse (échec d'authentification GCM).
export async function ouvrir(reponse, coffre) {
  try {
    const cle = await deriverCle(reponse, deB64(coffre.sel), coffre.iterations);
    const dechiffreur = crypto.createDecipheriv('aes-256-gcm', cle, deB64(coffre.iv));
    dechiffreur.setAuthTag(deB64(coffre.etiquette));
    const clair = Buffer.concat([dechiffreur.update(deB64(coffre.donnees)), dechiffreur.final()]);
    return JSON.parse(clair.toString('utf8'));
  } catch {
    return null;
  }
}

// Jeton de progression : « niveau.expiration.signature », signé HMAC-SHA256.
// Il prouve que le niveau a été réussi ; le niveau suivant l'exige.
const signer = (charge, secret) => crypto.createHmac('sha256', secret).update(charge).digest('base64url');

export function creerJeton(niveau, secret, maintenant = Date.now()) {
  const charge = `${niveau}.${maintenant + DUREE_JETON}`;
  return `${charge}.${signer(charge, secret)}`;
}

export function verifierJeton(jeton, niveau, secret, maintenant = Date.now()) {
  if (typeof jeton !== 'string' || jeton.length > 200) return false;
  const morceaux = jeton.split('.');
  if (morceaux.length !== 3) return false;
  const [n, expiration, signature] = morceaux;
  const attendue = Buffer.from(signer(`${n}.${expiration}`, secret));
  const recue = Buffer.from(signature);
  // Comparaison à temps constant (longueurs vérifiées d'abord : timingSafeEqual l'exige).
  if (attendue.length !== recue.length || !crypto.timingSafeEqual(attendue, recue)) return false;
  return n === String(niveau) && Number(expiration) > maintenant;
}

// Chiffre de Vigenère (lettres A-Z seulement, le reste est recopié) : sert à fabriquer
// l'énigme du niveau 1 au scellement.
export function vigenere(texte, cle, sens = 1) {
  const decalages = normaliser(cle).replace(/[^A-Z]/g, '').split('').map((c) => c.charCodeAt(0) - 65);
  let i = 0;
  return normaliser(texte).replace(/[A-Z]/g, (c) => {
    const d = decalages[i++ % decalages.length] * sens;
    return String.fromCharCode(((c.charCodeAt(0) - 65 + d + 26) % 26) + 65);
  });
}
