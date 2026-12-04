import { create } from 'zustand';

// Contenu du musée, chargé une seule fois depuis l'API.
let promesse = null;

const json = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  });

const ANNEE_MIN = 2006;

// Le musée public commence en 2006 : ce qui précède reste dans la base (et l'admin).
const lire = () => Promise.all(['oeuvres', 'salles', 'recit', 'epoques', 'annees'].map((r) => json(`/api/${r}`)))
  .then(([toutesOeuvres, salles, recit, toutesEpoques, toutesAnnees]) => {
    const oeuvres = toutesOeuvres.filter((o) => o.annee == null || o.annee >= ANNEE_MIN);
    const epoques = toutesEpoques.filter((e) => e.fin == null || e.fin >= ANNEE_MIN);
    const annees = toutesAnnees.filter((a) => a.annee >= ANNEE_MIN);
    return { oeuvres, salles, recit, epoques: avecArrets(epoques, oeuvres), annees, etat: 'pret' };
  });

// Une époque « comprimée » ne s'arrête qu'aux années qui ont une œuvre.
const avecArrets = (epoques, oeuvres) => epoques.map((e) => (e.comprimee
  ? { ...e, arrets: [...new Set(oeuvres.map((o) => o.annee).filter((a) => a >= e.debut && a <= e.fin))] }
  : e));

export const useMusee = create((set) => ({
  oeuvres: [],
  salles: [],
  recit: { intro: [], fin: '', journal: [] },
  epoques: [],
  annees: [],
  etat: 'vide', // vide | chargement | pret | erreur

  charger() {
    if (promesse) return promesse;
    set({ etat: 'chargement' });
    promesse = lire()
      .then(set)
      .catch(() => {
        promesse = null;
        set({ etat: 'erreur' });
      });
    return promesse;
  },

  // Relit le contenu sans repasser par l'écran d'attente (après une modification admin).
  recharger: () => lire().then(set).catch(() => {}),
}));

export const trouverOeuvre = (oeuvres, id) => oeuvres.find((o) => o.id === id);
export const trouverSalle = (salles, id) => salles.find((s) => s.id === id);
export const oeuvresDeSalle = (oeuvres, id) => oeuvres.filter((o) => o.salle === id);

export const parcoursGuide = (oeuvres) =>
  oeuvres.filter((o) => o.visite).sort((a, b) => a.visite.ordre - b.visite.ordre);

export const useOeuvre = (id) => useMusee((s) => trouverOeuvre(s.oeuvres, id));
export const useSalle = (id) => useMusee((s) => trouverSalle(s.salles, id));

export const LIBELLES_TYPE = {
  reel: 'Réel',
  futur: 'Futur plausible',
  jamais: 'Jamais réalisé',
};

export const anneeTexte = (o) => (o.annee ? String(o.annee) : 'Jamais');
