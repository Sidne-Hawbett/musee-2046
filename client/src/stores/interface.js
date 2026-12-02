import { create } from 'zustand';

// État d'interface non conservé : ouverture du panneau de réglages depuis n'importe où.
export const useInterface = create((set) => ({
  reglagesOuverts: false,
  ouvrirReglages: () => set({ reglagesOuverts: true }),
  fermerReglages: () => set({ reglagesOuverts: false }),
}));
