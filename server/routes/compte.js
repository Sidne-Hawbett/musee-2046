// « Mon compte » (/api/admin/compte) : changer l'identifiant ou le mot de passe. La session et
// l'origine sont déjà vérifiées ; le mot de passe actuel est redemandé à chaque fois.
import { Router } from 'express';
import {
  changerMotDePasse, noter, ouvrirSession, renommerAdmin, verifierConnexion, LONGUEUR_MAX,
} from '../admin/comptes.js';
import { poserCookie, verrouParNom, TROP_D_ESSAIS_COMPTE } from '../admin/protection.js';
import { Refus } from '../admin/validation.js';
import {
  identifiantValide, normaliserIdentifiant, refusNouveauMotDePasse, REGLE_IDENTIFIANT,
} from '../../client/src/admin/regles.js';

const corriger = (champs) => new Refus('Certains champs sont à corriger.', 400, champs);
const texte = (x) => (typeof x === 'string' ? x : '');

export default function routesCompte() {
  const router = Router();
  const verrou = verrouParNom(); // cinq mots de passe actuels faux, puis un quart d'heure

  async function confirmer(admin, actuel) {
    if (!verrou.entamer(admin.id)) throw new Refus(TROP_D_ESSAIS_COMPTE, 429);
    const juste = actuel.length <= LONGUEUR_MAX && await verifierConnexion(admin.identifiant, actuel);
    if (!juste) throw corriger({ actuel: 'Mot de passe actuel incorrect.' });
    verrou.reussi(admin.id);
  }

  const route = (traiter) => (req, res, next) => traiter(req, res).catch(next);

  router.put('/identifiant', route(async (req, res) => {
    const nouveau = normaliserIdentifiant(texte(req.body?.identifiant));
    const actuel = texte(req.body?.actuel);
    const champs = {};
    if (!identifiantValide(nouveau)) champs.identifiant = `${REGLE_IDENTIFIANT}.`;
    else if (nouveau === req.admin.identifiant) champs.identifiant = 'C\'est déjà votre identifiant.';
    if (!actuel) champs.actuel = 'Saisissez votre mot de passe actuel.';
    if (Object.keys(champs).length) throw corriger(champs);
    await confirmer(req.admin, actuel);
    renommerAdmin(req.admin.id, nouveau);
    noter(req.admin.id, 'identifiant changé', nouveau);
    res.json({ identifiant: nouveau });
  }));

  router.put('/mot-de-passe', route(async (req, res) => {
    const actuel = texte(req.body?.actuel);
    const nouveau = texte(req.body?.nouveau);
    const champs = {};
    if (!actuel) champs.actuel = 'Saisissez votre mot de passe actuel.';
    const refus = refusNouveauMotDePasse(nouveau, actuel, req.admin.identifiant);
    if (refus) champs.nouveau = refus;
    if (texte(req.body?.confirmation) !== nouveau) champs.confirmation = 'Les deux saisies diffèrent.';
    if (Object.keys(champs).length) throw corriger(champs);
    await confirmer(req.admin, actuel);
    // Toutes les sessions se ferment ; celle-ci repart avec un jeton neuf.
    await changerMotDePasse(req.admin.identifiant, nouveau);
    poserCookie(req, res, ouvrirSession(req.admin.id));
    noter(req.admin.id, 'mot de passe changé', req.admin.identifiant);
    res.json({});
  }));

  return router;
}
