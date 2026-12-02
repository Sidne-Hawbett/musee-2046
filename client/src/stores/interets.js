import { useMemo } from 'react';
import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';
import { useMusee, oeuvresDeSalle, parcoursGuide, trouverSalle } from './musee.js';

const CLE = 'musee2046.interets';
const enregistre = lireStockage(CLE, { salles: [], passe: false });

// F15 — Centres d'intérêt : sans inscription, gardés dans le navigateur (localStorage).
export const useInterets = create((set, get) => {
  const garder = (salles, passe) => {
    ecrireStockage(CLE, { salles, passe });
    set({ salles, passe });
  };
  return {
    salles: Array.isArray(enregistre.salles) ? enregistre.salles : [],
    passe: Boolean(enregistre.passe),
    basculer(id) {
      const { salles } = get();
      garder(salles.includes(id) ? salles.filter((s) => s !== id) : [...salles, id], false);
    },
    passer: () => garder([], true),
    effacer: () => garder([], false),
  };
});

// Salles choisies d'abord, ordre d'origine conservé pour le reste.
export const prioritaires = (liste, choisies) => [
  ...liste.filter((s) => choisies.includes(s.id)),
  ...liste.filter((s) => !choisies.includes(s.id)),
];

// « nombre » œuvres prises à intervalles réguliers dans une liste rangée par année.
function repartir(liste, nombre) {
  if (liste.length <= nombre) return liste;
  return Array.from({ length: nombre }, (_, i) => liste[Math.round((i * (liste.length - 1)) / Math.max(1, nombre - 1))]);
}

// Visite guidée : œuvres des salles choisies (en alternant les salles, 10 au maximum),
// complétées par la visite standard si moins de 8 ; sinon visite standard.
export function composerVisite(oeuvres, choisies) {
  const defaut = parcoursGuide(oeuvres);
  const avecGuide = (o) => ({ ...o, guide: o.visite?.commentaire ?? o.narration ?? '' });
  if (!choisies.length) return defaut.map(avecGuide);

  // Dans chaque salle choisie, des œuvres réparties de la plus ancienne à la plus lointaine.
  const quota = Math.ceil(10 / choisies.length);
  const parSalle = choisies.map((id) => repartir(oeuvresDeSalle(oeuvres, id), quota)).filter((l) => l.length);
  const retenues = [];
  for (let rang = 0; retenues.length < 10 && parSalle.some((l) => l[rang]); rang++) {
    for (const liste of parSalle) {
      if (liste[rang] && retenues.length < 10) retenues.push(liste[rang]);
    }
  }
  for (const o of defaut) {
    if (retenues.length >= 8) break;
    if (!retenues.some((r) => r.id === o.id)) retenues.push(o);
  }
  return retenues.sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999)).map(avecGuide);
}

export function useVisite() {
  const oeuvres = useMusee((s) => s.oeuvres);
  const choisies = useInterets((s) => s.salles);
  return useMemo(() => composerVisite(oeuvres, choisies), [oeuvres, choisies]);
}

// Noms des salles choisies, pour les phrases « mises en avant pour vous ».
export function useNomsInterets() {
  const salles = useMusee((s) => s.salles);
  const choisies = useInterets((s) => s.salles);
  return choisies.map((id) => trouverSalle(salles, id)?.nom).filter(Boolean);
}
