import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.cyber';

// Progression du Cyber Escape Challenge : la preuve signée de chaque coffre ouvert (jeton)
// et le dossier qu'il contenait. Jamais la réponse tapée par le joueur.
const VIDE = { jetons: {}, dossiers: {} };
const lu = lireStockage(CLE, VIDE);
const depart = lu && typeof lu.jetons === 'object' && typeof lu.dossiers === 'object' ? lu : VIDE;

export const useCyber = create((set, get) => {
  const enregistrer = (etat) => {
    ecrireStockage(CLE, etat);
    set(etat);
  };
  return {
    jetons: depart.jetons,
    dossiers: depart.dossiers,

    reussir(n, jeton, dossier) {
      const { jetons, dossiers } = get();
      enregistrer({ jetons: { ...jetons, [n]: jeton }, dossiers: { ...dossiers, [n]: dossier } });
    },
    recommencer() {
      enregistrer(VIDE);
    },
  };
});

// Premier coffre encore scellé (ou total + 1 si tout est ouvert).
export const coffreCourant = (dossiers, total) => {
  for (let n = 1; n <= total; n++) if (!dossiers[n]) return n;
  return total + 1;
};
