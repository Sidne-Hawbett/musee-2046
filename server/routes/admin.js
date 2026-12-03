// API de l'espace admin (/api/admin). Rien ici n'est mis en cache.
import express, { Router } from 'express';
import { fermerSession, noter, ouvrirSession, verifierConnexion, LONGUEUR_MAX } from '../admin/comptes.js';
import {
  exigerAdmin, limiteParAdresse, lireJeton, poserCookie, retirerCookie, verifierOrigine, verrouParNom, TROP_D_ESSAIS,
} from '../admin/protection.js';

const REFUS = 'Identifiant ou mot de passe incorrect.';

export default function routesAdmin() {
  const router = Router();
  const verrou = verrouParNom();

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Robots-Tag', 'noindex');
    next();
  });
  router.use(verifierOrigine);

  router.post('/connexion', limiteParAdresse(), express.json({ limit: '2kb' }), async (req, res, next) => {
    try {
      const { identifiant, motDePasse } = req.body ?? {};
      if (typeof identifiant !== 'string' || typeof motDePasse !== 'string'
        || identifiant.length > 40 || motDePasse.length > LONGUEUR_MAX) {
        return res.status(401).json({ erreur: REFUS });
      }
      const nom = identifiant.trim().toLowerCase();
      if (!verrou.entamer(nom)) return res.status(429).json({ erreur: TROP_D_ESSAIS });
      const admin = await verifierConnexion(nom, motDePasse);
      if (!admin) return res.status(401).json({ erreur: REFUS });
      verrou.reussi(nom);
      fermerSession(lireJeton(req));
      poserCookie(req, res, ouvrirSession(admin.id));
      noter(admin.id, 'connexion', admin.identifiant);
      return res.json({ identifiant: admin.identifiant });
    } catch (erreur) {
      return next(erreur);
    }
  });

  // Tout ce qui suit demande une session.
  router.use(exigerAdmin);

  router.get('/moi', (req, res) => res.json({ identifiant: req.admin.identifiant }));

  router.post('/deconnexion', (req, res) => {
    fermerSession(lireJeton(req));
    retirerCookie(req, res);
    noter(req.admin.id, 'déconnexion', req.admin.identifiant);
    res.json({});
  });

  router.use((_req, res) => res.status(404).json({ erreur: 'Ressource introuvable' }));

  return router;
}
