import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { useMuseeStore } from './musee.js';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.interets';

// F15 — Centres d'intérêt : sans inscription, gardés dans le navigateur (localStorage).
export const useInteretsStore = defineStore('interets', () => {
  const musee = useMuseeStore();
  const enregistre = lireStockage(CLE, { salles: [], passe: false });
  const salles = ref(Array.isArray(enregistre.salles) ? enregistre.salles : []);
  const passe = ref(Boolean(enregistre.passe));

  watch([salles, passe], () => ecrireStockage(CLE, { salles: salles.value, passe: passe.value }), { deep: true });

  const actif = computed(() => salles.value.length > 0);
  const estChoisie = (id) => salles.value.includes(id);

  function basculer(id) {
    salles.value = estChoisie(id) ? salles.value.filter((s) => s !== id) : [...salles.value, id];
    passe.value = false;
  }
  function passer() {
    salles.value = [];
    passe.value = true;
  }
  function effacer() {
    salles.value = [];
    passe.value = false;
  }

  // Salles choisies d'abord, ordre d'origine conservé pour le reste.
  const prioritaires = (liste) => [
    ...liste.filter((s) => estChoisie(s.id)),
    ...liste.filter((s) => !estChoisie(s.id)),
  ];

  const noms = computed(() =>
    salles.value.map((id) => musee.salle(id)?.nom).filter(Boolean),
  );

  // Visite guidée : œuvres des salles choisies (en alternant les salles, 10 au maximum),
  // complétées par la visite standard si moins de 8 ; sinon visite standard.
  const visite = computed(() => {
    const defaut = musee.visiteGuidee;
    const avecGuide = (o) => ({ ...o, guide: o.visite?.commentaire ?? o.narration ?? '' });
    if (!actif.value) return defaut.map(avecGuide);

    const parSalle = salles.value.map((id) => musee.oeuvresDeSalle(id)).filter((l) => l.length);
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
    return retenues
      .sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999))
      .map(avecGuide);
  });

  return { salles, passe, actif, noms, estChoisie, basculer, passer, effacer, prioritaires, visite };
});
