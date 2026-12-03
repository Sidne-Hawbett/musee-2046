import { Router } from 'express';
import { lireOeuvres, lireOeuvre, lireSalles, lireRecit, lireEpoques, lireAnnees } from '../db.js';
import { avecPhoto } from '../photos.js';

const router = Router();
const ID_VALIDE = /^[a-z0-9-]{1,60}$/;

// Le contenu change rarement, mais une modification faite dans l'espace admin doit se voir
// aussitôt : le navigateur garde la réponse et la fait confirmer (ETag, réponse 304 sinon).
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-cache');
  next();
});

// Récit d'introduction et mot de la fin, dits par le Voyageur.
router.get('/recit', (_req, res) => {
  res.json(lireRecit());
});

// Un titre par année, de 2006 à 2046, avec les œuvres de cette année.
router.get('/annees', (_req, res) => {
  res.json(lireAnnees());
});

// Ces deux listes signalent les photos présentes sur le disque.
router.get('/epoques', (_req, res) => {
  res.json(lireEpoques().map(avecPhoto('epoques')));
});

router.get('/salles', (_req, res) => {
  res.json(lireSalles().map(avecPhoto('salles')));
});

router.get('/oeuvres', (req, res) => {
  const { salle } = req.query;
  if (salle !== undefined && (typeof salle !== 'string' || !ID_VALIDE.test(salle))) {
    return res.status(400).json({ erreur: 'Paramètre « salle » invalide' });
  }
  res.json(lireOeuvres(salle));
});

router.get('/oeuvres/:id', (req, res) => {
  const { id } = req.params;
  if (!ID_VALIDE.test(id)) return res.status(400).json({ erreur: 'Identifiant invalide' });
  const oeuvre = lireOeuvre(id);
  if (!oeuvre) return res.status(404).json({ erreur: 'Œuvre introuvable' });
  res.json(oeuvre);
});

export default router;
