import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { creerJeton, ouvrir, verifierJeton } from '../cyber/coffre.js';

// API du Cyber Escape Challenge, montée sur /api/cyber.
// La réponse du joueur n'est jamais stockée ni journalisée : elle sert seulement de clé.
//
// Défense en profondeur :
//   1. validation stricte de la requête (forme, longueur, caractères de contrôle) ;
//   2. 10 essais par minute et par IP (force brute) ;
//   3. au plus 4 dérivations PBKDF2 en même temps (déni de service par le calcul) ;
//   4. jeton signé exigé du coffre précédent (pas de saut d'étape), lié à la version des
//      archives (un rescellement invalide les anciens jetons) ;
//   5. verrou progressif : après 5 échecs sur un même coffre, l'IP attend 30 s, puis 1 min,
//      2 min… (5 min au plus) avant de pouvoir réessayer ce coffre ;
//   6. aucune information divulguée : même réponse, même durée, qu'elle soit fausse ou juste
//      au premier octet (PBKDF2 s'exécute toujours en entier).

const MAX_CALCULS = 4;
const ECHECS_MAX = 5;
const PAUSE_BASE = 30 * 1000;
const PAUSE_MAX = 5 * 60 * 1000;
const MAX_SUIVIS = 10000;
const CONTROLE = /[\u0000-\u001f\u007f]/;

const lire = (nom) => {
  const url = new URL(`../data/${nom}`, import.meta.url);
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : null;
};

// Les archives doivent être complètes et numérotées 1, 2, 3… : sinon, on refuse de démarrer
// le jeu plutôt que de servir un état incohérent.
export function verifierArchives(archives) {
  const niveaux = archives?.niveaux;
  if (!Array.isArray(niveaux) || niveaux.length === 0) return false;
  return niveaux.every((v, i) => v.n === i + 1
    && ['sel', 'iv', 'donnees', 'etiquette'].every((k) => typeof v.coffre?.[k] === 'string')
    && Number.isInteger(v.coffre.iterations) && v.coffre.iterations >= 1000);
}

export function creerRouteurCyber({
  mission, archives, secret, limite = 10, maxCalculs = MAX_CALCULS,
  echecsMax = ECHECS_MAX, pauseBase = PAUSE_BASE, maintenant = () => Date.now(),
}) {
  if (!verifierArchives(archives)) throw new Error('Archives du Cyber Escape invalides');
  const router = Router();
  const total = archives.niveaux.length;
  // Empreinte des archives : un jeton d'une ancienne version ne vaut plus rien.
  const version = crypto.createHash('sha256').update(JSON.stringify(archives)).digest('hex').slice(0, 12);
  const etape = (n) => `${version}-${n}`;
  let calculs = 0;

  // Échecs par IP et par coffre (en mémoire, rien d'autre que l'adresse et un compteur).
  const echecs = new Map();
  const cle = (req, n) => `${req.ip}|${n}`;
  function noterEchec(k) {
    const t = maintenant();
    if (echecs.size >= MAX_SUIVIS) {
      for (const [c, v] of echecs) if (v.jusqua <= t) echecs.delete(c);
      if (echecs.size >= MAX_SUIVIS) echecs.delete(echecs.keys().next().value);
    }
    const e = echecs.get(k) || { nombre: 0, jusqua: 0 };
    e.nombre += 1;
    if (e.nombre >= echecsMax) e.jusqua = t + Math.min(pauseBase * 2 ** (e.nombre - echecsMax), PAUSE_MAX);
    echecs.set(k, e);
  }

  // Énoncés publics, et le message chiffré du niveau 1 (fabriqué au scellement).
  const publique = {
    ...mission,
    niveaux: mission.niveaux.map((n) => {
      const message = archives.niveaux.find((a) => a.n === n.n)?.message;
      return message ? { ...n, message } : n;
    }),
  };

  router.get('/mission', (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.json(publique);
  });

  const limiteEssais = rateLimit({
    windowMs: 60 * 1000,
    limit: limite,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { erreur: 'Trop d\'essais. Le coffre se verrouille une minute.' },
  });

  router.post('/niveaux/:n', limiteEssais, async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const n = Number(req.params.n);
    const niveau = archives.niveaux.find((a) => a.n === n);
    const corps = req.body;
    if (!Number.isInteger(n) || !niveau) return res.status(400).json({ erreur: 'Coffre inconnu' });
    if (!corps || typeof corps !== 'object' || Array.isArray(corps)
      || Object.keys(corps).some((k) => k !== 'reponse' && k !== 'jeton')) {
      return res.status(400).json({ erreur: 'Requête invalide' });
    }
    const { reponse, jeton } = corps;
    if (typeof reponse !== 'string' || !reponse.trim() || reponse.length > 100 || CONTROLE.test(reponse)) {
      return res.status(400).json({ erreur: 'Réponse vide, trop longue ou illisible' });
    }
    if (n > 1 && !verifierJeton(jeton, etape(n - 1), secret)) {
      return res.status(403).json({ erreur: 'Ouvrez d\'abord le coffre précédent' });
    }
    const k = cle(req, n);
    const verrou = echecs.get(k);
    if (verrou && verrou.jusqua > maintenant()) {
      const secondes = Math.ceil((verrou.jusqua - maintenant()) / 1000);
      res.set('Retry-After', String(secondes));
      return res.status(429).json({ erreur: `Trop d'erreurs sur ce coffre : il se verrouille ${secondes} s. Profitez-en pour relire les pièces.`, attente: secondes });
    }
    if (calculs >= maxCalculs) {
      res.set('Retry-After', '5');
      return res.status(503).json({ erreur: 'Les coffres sont très demandés. Réessayez dans quelques secondes.' });
    }
    calculs++;
    try {
      const dossier = await ouvrir(reponse, niveau.coffre);
      if (!dossier) {
        noterEchec(k);
        return res.json({ reussi: false });
      }
      echecs.delete(k);
      return res.json({ reussi: true, niveau: n, jeton: creerJeton(etape(n), secret), dossier, fin: n === total });
    } catch (err) {
      return next(err);
    } finally {
      calculs--;
    }
  });

  return router;
}

// JSON mal formé sur /api/cyber : réponse neutre, et rien de la requête dans les journaux
// (le gestionnaire général afficherait le corps brut, donc la réponse tapée).
// eslint-disable-next-line no-unused-vars
export function erreursCyber(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ erreur: 'Requête invalide' });
  }
  console.error('Cyber Escape : erreur serveur');
  return res.status(500).json({ erreur: 'Erreur du serveur' });
}

// Sans CYBER_SECRET, un secret aléatoire est tiré au démarrage : les jetons ne survivent
// alors pas à un redémarrage (le joueur recommence la mission).
const secret = process.env.CYBER_SECRET || crypto.randomBytes(32).toString('hex');

function routeurParDefaut() {
  const indisponible = Router().use((_req, res) => res.status(503).json({ erreur: 'Archives non scellées' }));
  try {
    const mission = lire('cyber-mission.json');
    const archives = lire('cyber-archives.json');
    return mission && archives ? creerRouteurCyber({ mission, archives, secret }) : indisponible;
  } catch {
    console.error('Cyber Escape : archives illisibles, le jeu est désactivé.');
    return indisponible;
  }
}

// Tableau : routeur puis gestionnaire d'erreurs, montés ensemble en une ligne dans index.js.
export default [routeurParDefaut(), erreursCyber];
