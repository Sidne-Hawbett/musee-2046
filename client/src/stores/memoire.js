import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { useMuseeStore } from './musee.js';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.visitees';

// Mécanique « souvenirs qui s'effacent » : œuvres visitées et jauge de mémoire.
export const useMemoireStore = defineStore('memoire', () => {
  const musee = useMuseeStore();
  const visitees = ref(new Set(lireStockage(CLE, [])));
  const messageFinalVu = ref(lireStockage('musee2046.final', false));

  watch(visitees, (v) => ecrireStockage(CLE, [...v]), { deep: true });
  watch(messageFinalVu, (v) => ecrireStockage('musee2046.final', v));

  const total = computed(() => musee.oeuvres.length);
  const nombre = computed(
    () => musee.oeuvres.filter((o) => visitees.value.has(o.id)).length,
  );
  const pourcentage = computed(() =>
    total.value ? Math.round((nombre.value / total.value) * 100) : 0,
  );
  const complete = computed(() => total.value > 0 && nombre.value === total.value);

  const estVisitee = (id) => visitees.value.has(id);

  function visiter(id) {
    if (!visitees.value.has(id)) {
      const suivant = new Set(visitees.value);
      suivant.add(id);
      visitees.value = suivant;
    }
  }

  function reinitialiser() {
    visitees.value = new Set();
    messageFinalVu.value = false;
  }

  return {
    visitees, nombre, total, pourcentage, complete, messageFinalVu,
    estVisitee, visiter, reinitialiser,
  };
});
