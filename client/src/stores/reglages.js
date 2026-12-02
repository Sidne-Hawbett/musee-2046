import { defineStore } from 'pinia';
import { reactive, computed, watchEffect, ref } from 'vue';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.reglages';

const DEFAUTS = {
  taille: 100, // % de la taille de texte
  theme: 'auto', // auto | clair | sombre | contraste
  policeLisible: false,
  interligne: false,
  mouvementReduit: false,
  effacement: true, // effet « souvenirs qui s'effacent »
  facileALire: false,
  narrateur: true, // voix du Voyageur : narration immersive avant la fiche
  couloir3d: true, // décor en 3D de l'accueil
};

// Réglages d'accessibilité : ils ne font que changer des attributs sur <html>,
// que le CSS traduit en variables.
export const useReglagesStore = defineStore('reglages', () => {
  const r = reactive({ ...DEFAUTS, ...lireStockage(CLE, {}) });

  const mqMouvement = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemeMouvementReduit = ref(mqMouvement.matches);
  mqMouvement.addEventListener?.('change', (e) => (systemeMouvementReduit.value = e.matches));

  const mqContraste = window.matchMedia('(prefers-contrast: more)');
  const systemeContraste = ref(mqContraste.matches);
  mqContraste.addEventListener?.('change', (e) => (systemeContraste.value = e.matches));

  const mouvementReduitEffectif = computed(
    () => r.mouvementReduit || systemeMouvementReduit.value,
  );
  const contrasteEffectif = computed(
    () => r.theme === 'contraste' || (r.theme === 'auto' && systemeContraste.value),
  );
  // L'effacement n'est jamais actif en contraste élevé ou en mouvement réduit.
  const effacementActif = computed(
    () => r.effacement && !mouvementReduitEffectif.value && !contrasteEffectif.value,
  );

  // Le décor 3D est coupé si l'on réduit les animations ou en contraste élevé.
  const couloir3dActif = computed(
    () => r.couloir3d && !mouvementReduitEffectif.value && !contrasteEffectif.value,
  );

  watchEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = `${r.taille}%`;
    html.dataset.theme = r.theme;
    html.classList.toggle('police-lisible', r.policeLisible);
    html.classList.toggle('interligne', r.interligne);
    html.classList.toggle('mouvement-reduit', mouvementReduitEffectif.value);
    ecrireStockage(CLE, { ...r });
  });

  function reinitialiser() {
    Object.assign(r, DEFAUTS);
  }

  return {
    r, systemeMouvementReduit, mouvementReduitEffectif, contrasteEffectif,
    effacementActif, couloir3dActif, reinitialiser,
  };
});
