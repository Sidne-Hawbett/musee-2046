import { create } from 'zustand';

// Contenu du musée, chargé une seule fois depuis l'API.
let promesse = null;

const json = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  });

export const useMusee = create((set) => ({
  oeuvres: [],
  salles: [],
  recit: { intro: [], fin: '' },
  epoques: [],
  etat: 'vide', // vide | chargement | pret | erreur

  charger() {
    if (promesse) return promesse;
    set({ etat: 'chargement' });
    promesse = Promise.all([json('/api/oeuvres'), json('/api/salles'), json('/api/recit'), json('/api/epoques')])
      .then(([oeuvres, salles, recit, epoques]) => set({ oeuvres, salles, recit, epoques, etat: 'pret' }))
      .catch(() => {
        promesse = null;
        set({ etat: 'erreur' });
      });
    return promesse;
  },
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
