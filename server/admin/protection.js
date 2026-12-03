// Protections de l'espace admin : cookie de session, origine des requêtes, essais de connexion.
import rateLimit from 'express-rate-limit';
import { DUREE_SESSION, lireSession } from './comptes.js';

const COOKIE = 'musee_admin';
export const ESSAIS_MAX = 5;
const FENETRE = 15 * 60 * 1000;
export const TROP_D_ESSAIS = 'Trop de tentatives. Réessayez dans quelques minutes.';

export function lireJeton(req) {
  const paire = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return paire ? paire.slice(COOKIE.length + 1) : null;
}

// « Secure » dès que la connexion est en HTTPS (vu à travers le proxy), et toujours en production.
const options = (req) => ({
  httpOnly: true,
  sameSite: 'strict',
  path: '/',
  secure: req.secure || process.env.NODE_ENV === 'production',
});
export const poserCookie = (req, res, jeton) => res.cookie(COOKIE, jeton, { ...options(req), maxAge: DUREE_SESSION });
export const retirerCookie = (req, res) => res.clearCookie(COOKIE, options(req));

export function exigerAdmin(req, res, next) {
  const admin = lireSession(lireJeton(req));
  if (!admin) return res.status(401).json({ erreur: 'Connexion requise.' });
  req.admin = admin;
  return next();
}

// Contre les requêtes forgées : toute modification doit venir d'une page du musée (en-tête
// « Origin »), en JSON. SITE_ORIGINE sert si un proxy réécrit le nom d'hôte.
export function verifierOrigine(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const attendue = process.env.SITE_ORIGINE || `${req.protocol}://${req.get('host')}`;
  if (req.get('origin') !== attendue) return res.status(403).json({ erreur: 'Origine refusée.' });
  if (!/^application\/json\b/i.test(req.get('content-type') ?? '')) return res.status(415).json({ erreur: 'Envoi en JSON attendu.' });
  return next();
}

// Cinq essais ratés par quart d'heure et par adresse IP…
export const limiteParAdresse = () => rateLimit({
  windowMs: FENETRE,
  limit: ESSAIS_MAX,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erreur: TROP_D_ESSAIS },
});

export const TROP_D_ESSAIS_COMPTE = 'Trop d\'essais. Réessayez dans 15 minutes.';

// … et un verrou par identifiant, quelle que soit l'adresse. Il vaut pour tout nom essayé,
// existant ou non : il ne renseigne pas. En mémoire : un redémarrage le lève.
export function verrouParNom() {
  const essais = new Map(); // nom -> { n, jusqua }
  return {
    // Compte l'essai avant de le vérifier : des envois simultanés ne passent pas entre.
    entamer(nom) {
      const maintenant = Date.now();
      if (essais.size > 1000) for (const [cle, e] of essais) if (e.jusqua <= maintenant) essais.delete(cle);
      if (essais.size > 5000) essais.clear();
      const e = essais.get(nom);
      const n = e && e.jusqua > maintenant ? e.n : 0;
      if (n >= ESSAIS_MAX) return false;
      essais.set(nom, { n: n + 1, jusqua: maintenant + FENETRE });
      return true;
    },
    reussi: (nom) => essais.delete(nom),
  };
}
