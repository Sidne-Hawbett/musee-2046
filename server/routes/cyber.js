import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { creerJeton, ouvrir, verifierJeton } from '../cyber/coffre.js';

// API du Cyber Escape Challenge, montée sur /api/cyber.
// La réponse du joueur n'est jamais stockée ni journalisée : elle sert seulement de clé.

const lire = (nom) => {
  const url = new URL(`../data/${nom}`, import.meta.url);
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : null;
};

export function creerRouteurCyber({ mission, archives, secret, limite = 10 }) {
  const router = Router();
  const total = archives.niveaux.length;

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

  // 10 essais par minute et par adresse IP, compteur en mémoire seulement.
  const limiteEssais = rateLimit({
    windowMs: 60 * 1000,
    limit: limite,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { erreur: 'Trop d\'essais. Le coffre se verrouille une minute.' },
  });

  router.post('/niveaux/:n', limiteEssais, async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const n = Number(req.params.n);
      const niveau = archives.niveaux.find((a) => a.n === n);
      const corps = req.body;
      // Validation stricte : un objet avec « reponse » (texte court) et, au besoin, « jeton ».
      if (!Number.isInteger(n) || !niveau) return res.status(400).json({ erreur: 'Coffre inconnu' });
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)
        || Object.keys(corps).some((k) => k !== 'reponse' && k !== 'jeton')) {
        return res.status(400).json({ erreur: 'Requête invalide' });
      }
      const { reponse, jeton } = corps;
      if (typeof reponse !== 'string' || !reponse.trim() || reponse.length > 100) {
        return res.status(400).json({ erreur: 'Réponse vide ou trop longue' });
      }
      // Impossible de sauter un coffre : le niveau n exige la preuve signée du niveau n - 1.
      if (n > 1 && !verifierJeton(jeton, n - 1, secret)) {
        return res.status(403).json({ erreur: 'Ouvrez d\'abord le coffre précédent' });
      }
      const dossier = await ouvrir(reponse, niveau.coffre);
      if (!dossier) return res.json({ reussi: false });
      return res.json({ reussi: true, niveau: n, jeton: creerJeton(n, secret), dossier, fin: n === total });
    } catch (err) {
      return next(err);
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
const mission = lire('cyber-mission.json');
const archives = lire('cyber-archives.json');

const routeur = mission && archives
  ? creerRouteurCyber({ mission, archives, secret })
  : Router().use((_req, res) => res.status(503).json({ erreur: 'Archives non scellées' }));

// Tableau : routeur puis gestionnaire d'erreurs, montés ensemble en une ligne dans index.js.
export default [routeur, erreursCyber];
