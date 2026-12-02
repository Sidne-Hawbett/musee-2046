import { Router } from 'express';
import { oeuvres, salles, narration } from '../data/index.js';

const router = Router();
const ID_VALIDE = /^[a-z0-9-]{1,60}$/;

// Le contenu change rarement : on autorise un court cache navigateur.
router.use((_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=300');
  next();
});

// Récit d'introduction et mot de la fin, dits par le Voyageur.
router.get('/recit', (_req, res) => {
  res.json({ intro: narration.intro, fin: narration.fin });
});

router.get('/salles', (_req, res) => {
  res.json(
    salles.map((s) => ({
      ...s,
      nombreOeuvres: oeuvres.filter((o) => o.salle === s.id).length,
    })),
  );
});

router.get('/oeuvres', (req, res) => {
  const { salle } = req.query;
  if (salle !== undefined) {
    if (typeof salle !== 'string' || !ID_VALIDE.test(salle)) {
      return res.status(400).json({ erreur: 'Paramètre « salle » invalide' });
    }
    return res.json(oeuvres.filter((o) => o.salle === salle));
  }
  res.json(oeuvres);
});

router.get('/oeuvres/:id', (req, res) => {
  const { id } = req.params;
  if (!ID_VALIDE.test(id)) return res.status(400).json({ erreur: 'Identifiant invalide' });
  const oeuvre = oeuvres.find((o) => o.id === id);
  if (!oeuvre) return res.status(404).json({ erreur: 'Œuvre introuvable' });
  res.json(oeuvre);
});

export default router;
