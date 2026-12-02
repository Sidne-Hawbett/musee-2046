import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';
import { useMusee } from './musee.js';

const CLE = 'musee2046.visitees';
const CLE_FINAL = 'musee2046.final';

const lues = lireStockage(CLE, []);

// Mécanique « souvenirs qui s'effacent » : œuvres visitées et jauge de mémoire.
export const useMemoire = create((set, get) => ({
  visitees: new Set(Array.isArray(lues) ? lues : []),
  messageFinalVu: Boolean(lireStockage(CLE_FINAL, false)),

  visiter(id) {
    if (get().visitees.has(id)) return;
    const visitees = new Set(get().visitees).add(id);
    ecrireStockage(CLE, [...visitees]);
    set({ visitees });
  },
  marquerMessageFinalVu() {
    ecrireStockage(CLE_FINAL, true);
    set({ messageFinalVu: true });
  },
  reinitialiser() {
    ecrireStockage(CLE, []);
    ecrireStockage(CLE_FINAL, false);
    set({ visitees: new Set(), messageFinalVu: false });
  },
}));

export function useProgression() {
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const total = oeuvres.length;
  const nombre = oeuvres.filter((o) => visitees.has(o.id)).length;
  return {
    total,
    nombre,
    pourcentage: total ? Math.round((nombre / total) * 100) : 0,
    complete: total > 0 && nombre === total,
  };
}

export const useEstVisitee = (id) => useMemoire((s) => s.visitees.has(id));
