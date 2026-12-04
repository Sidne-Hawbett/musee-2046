// API de l'espace admin (/api/admin). Rien ici n'est mis en cache.
import express, { Router } from 'express';
import {
  derniereModification, fermerSession, lireJournal, lireModifications, noter, ouvrirSession, verifierConnexion, LONGUEUR_MAX,
} from '../admin/comptes.js';
import routesCompte from './compte.js';
import {
  consequencesOeuvre, creerOeuvre, creerSalle, deplacerOeuvres,ecrireImage, lireImage, modifierOeuvre, modifierSalle, nombreSalles, salleExiste,
  supprimerOeuvre, supprimerSalle, GENRES,
} from '../admin/contenu.js';
import { decoder, enregistrerPhoto } from '../admin/photos.js';
import { Refus, validerCredits, validerId, validerOeuvre, validerSalle } from '../admin/validation.js';
import {
  db, lireEpoques, lireOeuvre, lireOeuvres, lireSalles, lireVotes, lireVotesDuJour,
} from '../db.js';
import { avecPhoto } from '../photos.js';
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

  // Les photos arrivent en base 64 dans le JSON : 3 Mo de photo font 4 Mo d'envoi. Cette limite
  // n'est ouverte qu'après la vérification de la session.
  router.put('/photos/:genre/:id', express.json({ limit: '4200kb' }), (req, res) => {
    const { genre } = req.params;
    if (!GENRES.includes(genre)) throw new Refus('Ressource introuvable.', 404);
    const id = validerId(req.params.id);
    const ancienne = lireImage(genre, id);
    const credits = validerCredits(req.body);
    const { contenu } = req.body;
    if (!contenu && !ancienne) throw new Refus('Choisissez une photo.', 400, { fichier: 'Choisissez une photo.' });
    const fichier = contenu ? enregistrerPhoto(genre, id, decoder(contenu)) : null;
    const image = ecrireImage(genre, id, credits, fichier);
    noter(req.admin.id, contenu ? 'photo remplacée' : 'crédits modifiés', `${genre}/${id}`);
    res.json(image);
  });

  // Une fiche s'enregistre avec sa photo, quand elle en apporte une : tout est vérifié d'abord,
  // puis écrit d'un seul tenant.
  const enregistrerFiche = db.transaction((id, creation, oeuvre, photo) => {
    if (creation) creerOeuvre(id, oeuvre);
    else modifierOeuvre(id, oeuvre);
    if (!photo) return;
    const fichier = photo.decodee ? enregistrerPhoto('oeuvres', id, photo.decodee) : null;
    ecrireImage('oeuvres', id, photo.credits, fichier);
  });

  function fiche(req, id, creation) {
    const envoi = req.body?.photo;
    const champs = {};
    let statut = 400;
    const essayer = (action, prefixe = '') => {
      try {
        return action();
      } catch (erreur) {
        if (!(erreur instanceof Refus) || !erreur.champs) throw erreur;
        statut = erreur.statut;
        for (const [cle, message] of Object.entries(erreur.champs)) {
          // Le texte de remplacement est celui de la fiche : une seule erreur pour les deux.
          if (cle !== 'alt') champs[prefixe + cle] = message;
          else champs.alt = message;
        }
        return null;
      }
    };
    const oeuvre = essayer(() => validerOeuvre(envoi ? { ...req.body, alt: envoi.alt } : req.body, salleExiste));
    let photo = null;
    if (envoi) {
      const ancienne = creation ? null : lireImage('oeuvres', id);
      const credits = essayer(() => validerCredits(envoi), 'photo.');
      if (!envoi.contenu && !ancienne) champs['photo.fichier'] = 'Choisissez une photo.';
      const decodee = envoi.contenu ? essayer(() => decoder(envoi.contenu), 'photo.') : null;
      photo = { credits, decodee };
    }
    if (Object.keys(champs).length) throw new Refus('Certains champs sont à corriger.', statut, champs);
    enregistrerFiche(id, creation, oeuvre, photo);
    noter(req.admin.id, creation ? 'œuvre créée' : 'œuvre modifiée', id);
    if (photo) noter(req.admin.id, photo.decodee ? 'photo remplacée' : 'crédits modifiés', `oeuvres/${id}`);
    return lireOeuvre(id);
  }

  router.post('/oeuvres', express.json({ limit: '4200kb' }), (req, res) => {
    res.status(201).json(fiche(req, validerId(req.body?.id), true));
  });
  router.put('/oeuvres/:id', express.json({ limit: '4200kb' }), (req, res) => {
    const id = validerId(req.params.id);
    // Une œuvre inconnue se dit avant toute vérification.
    lireImage('oeuvres', id);
    res.json(fiche(req, id, false));
  });

  router.use(express.json({ limit: '100kb' }));
  router.use('/compte', routesCompte());

  router.get('/contenu', (_req, res) => res.json({
    oeuvres: lireOeuvres(),
    salles: lireSalles().map(avecPhoto('salles')),
    epoques: lireEpoques().map(avecPhoto('epoques')),
  }));

  router.get('/tableau', (_req, res) => res.json({
    salles: lireSalles().map(({ id, nom, nombreOeuvres }) => ({ id, nom, nombreOeuvres })),
    journal: lireJournal(60),
    modifications: lireModifications(10),
    votes: { jour: lireVotesDuJour(), total: lireVotes().reduce((n, v) => n + v.total, 0) },
  }));

  router.get('/journal', (req, res) => {
    const n = Number(req.query.n);
    res.json(lireJournal(Number.isInteger(n) && n > 0 ? Math.min(n, 2000) : 50));
  });

  // Chaque modification réussie est inscrite au journal.
  const noterEt = (req, action, cible) => noter(req.admin.id, action, cible);

  router.post('/oeuvres-lot/salle', (req, res) => {
    const { ids, salle } = req.body ?? {};
    if (!Array.isArray(ids) || !ids.length || ids.length > 500) throw new Refus('Choisissez des œuvres.');
    const deplacees = deplacerOeuvres([...new Set(ids.map(validerId))], salle);
    deplacees.forEach((id) => noterEt(req, 'œuvre déplacée', id));
    res.json({ deplacees: deplacees.length });
  });
  router.get('/oeuvres/:id/consequences', (req, res) => res.json(consequencesOeuvre(validerId(req.params.id))));
  router.get('/oeuvres/:id/modification', (req, res) => res.json(derniereModification(validerId(req.params.id))));
  router.delete('/oeuvres/:id', (req, res) => {
    const id = validerId(req.params.id);
    supprimerOeuvre(id);
    noterEt(req, 'œuvre supprimée', id);
    res.json({});
  });

  router.post('/salles', (req, res) => {
    const id = validerId(req.body?.id);
    creerSalle(id, validerSalle(req.body, nombreSalles() + 1));
    noterEt(req, 'salle créée', id);
    res.status(201).json({ id });
  });
  router.put('/salles/:id', (req, res) => {
    const id = validerId(req.params.id);
    modifierSalle(id, validerSalle(req.body, nombreSalles()));
    noterEt(req, 'salle modifiée', id);
    res.json({ id });
  });
  router.delete('/salles/:id', (req, res) => {
    const id = validerId(req.params.id);
    supprimerSalle(id);
    noterEt(req, 'salle supprimée', id);
    res.json({});
  });

  router.use((_req, res) => res.status(404).json({ erreur: 'Ressource introuvable' }));

  // Les refus attendus disent quoi corriger ; le reste va au gestionnaire général.
  router.use((erreur, _req, res, next) => {
    if (!(erreur instanceof Refus)) return next(erreur);
    return res.status(erreur.statut).json({ erreur: erreur.message, champs: erreur.champs });
  });

  return router;
}
