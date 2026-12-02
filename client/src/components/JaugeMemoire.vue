<script setup>
import { ref, watch } from 'vue';
import { useMemoireStore } from '../stores/memoire.js';

defineProps({ compacte: { type: Boolean, default: false } });
const memoire = useMemoireStore();

// Petite pulsation quand un souvenir est restauré
const pulse = ref(false);
let minuteur;
watch(() => memoire.pourcentage, (nouveau, ancien) => {
  if (nouveau > ancien) {
    pulse.value = true;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => (pulse.value = false), 900);
  }
});
</script>

<template>
  <div class="jauge" :class="{ compacte, pulse }">
    <span :id="compacte ? 'jauge-libelle-c' : 'jauge-libelle'" class="libelle">
      Mémoire restaurée
    </span>
    <div
      class="piste"
      role="progressbar"
      :aria-labelledby="compacte ? 'jauge-libelle-c' : 'jauge-libelle'"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="memoire.pourcentage"
      :aria-valuetext="`${memoire.pourcentage} % : ${memoire.nombre} œuvres restaurées sur ${memoire.total}`"
    >
      <div class="remplissage" :style="{ width: memoire.pourcentage + '%' }"></div>
    </div>
    <span class="valeur" aria-hidden="true">{{ memoire.pourcentage }} %</span>
    <span v-if="!compacte" class="detail">{{ memoire.nombre }} / {{ memoire.total }} œuvres</span>
  </div>
</template>

<style scoped>
.jauge { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
.libelle { color: var(--texte-doux); font-weight: 600; }
.piste {
  position: relative;
  width: 7rem;
  height: 0.7rem;
  border-radius: 999px;
  background: var(--fond-3);
  border: 1px solid var(--bordure);
  overflow: hidden;
}
.remplissage {
  height: 100%;
  background: linear-gradient(90deg, var(--reel), var(--futur));
  transition: width 0.6s ease;
}
.valeur { font-weight: 700; font-variant-numeric: tabular-nums; min-width: 3.2ch; }
.detail { color: var(--texte-doux); }
.pulse .piste { animation: pulsation 0.9s ease-out; }
.pulse .valeur { animation: gonfle 0.9s ease-out; display: inline-block; }
@keyframes pulsation {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--reel) 70%, transparent); }
  100% { box-shadow: 0 0 0 12px transparent; }
}
@keyframes gonfle { 30% { transform: scale(1.35); color: var(--reel); } }
.compacte .libelle { display: none; }
@media (min-width: 40rem) {
  .compacte .libelle { display: inline; }
}
.jauge:not(.compacte) .piste { width: min(100%, 18rem); height: 1rem; }
</style>
