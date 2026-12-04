// « Mon compte » (PUT /api/admin/compte) : l'identifiant, le mot de passe, ou les deux d'un coup.
// La session et l'origine sont déjà vérifiées ; le mot de passe actuel est redemandé à chaque fois.
import { Router } from 'express';
import { modifierCompte, ouvrirSession, verifierConnexion, LONGUEUR_MAX } from '../admin/comptes.js';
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

  async function modifier(req, res) {
    const saisi = normaliserIdentifiant(texte(req.body?.identifiant));
    const actuel = texte(req.body?.actuel);
    const nouveau = texte(req.body?.nouveau);
    const confirmation = texte(req.body?.confirmation);
    // Un identifiant inchangé n'est pas revérifié (il a pu être créé en ligne de commande).
    const identifiant = saisi && saisi !== req.admin.identifiant ? saisi : null;
    // Les deux champs vides : le mot de passe reste.
    const motDePasse = nouveau || confirmation ? nouveau : null;
    if (!identifiant && motDePasse === null) throw new Refus('Aucune modification à enregistrer.', 400);

    const champs = {};
    if (identifiant && !identifiantValide(identifiant)) champs.identifiant = `${REGLE_IDENTIFIANT}.`;
    if (!actuel) champs.actuel = 'Saisissez votre mot de passe actuel.';
    if (motDePasse !== null) {
      const refus = refusNouveauMotDePasse(motDePasse, actuel, identifiant ?? req.admin.identifiant);
      if (refus) champs.nouveau = refus;
      if (confirmation !== motDePasse) champs.confirmation = 'Les deux saisies diffèrent.';
    }
    if (Object.keys(champs).length) throw corriger(champs);

    await confirmer(req.admin, actuel);
    await modifierCompte(req.admin, { identifiant, motDePasse });
    // Un nouveau mot de passe ferme toutes les sessions ; celle-ci repart avec un jeton neuf.
    if (motDePasse !== null) poserCookie(req, res, ouvrirSession(req.admin.id));
    res.json({ identifiant: identifiant ?? req.admin.identifiant, motDePasseChange: motDePasse !== null });
  }

  router.put('/', (req, res, next) => modifier(req, res).catch(next));

  return router;
}
