import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { idsOeuvres } from '../data/index.js';
import { ajouterVote, lireVotes } from '../votesStore.js';

const router = Router();

// Un vote par visiteur (adresse IP) et par minute. Aucune donnée n'est stockée :
// le compteur vit en mémoire et l'IP n'est jamais écrite sur le disque.
const limiteVote = rateLimit({
  windowMs: 60 * 1000,
  limit: 1,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erreur: 'Un seul vote par minute. Réessayez dans un instant.' },
});

router.get('/', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(lireVotes());
});

router.post('/', limiteVote, (req, res) => {
  const oeuvreId = req.body?.oeuvreId;
  // Validation stricte : uniquement un identifiant d'œuvre existant, aucun texte libre.
  if (typeof oeuvreId !== 'string' || !idsOeuvres.has(oeuvreId)) {
    return res.status(400).json({ erreur: 'Œuvre inconnue' });
  }
  ajouterVote(oeuvreId);
  res.status(201).json(lireVotes());
});

export default router;
