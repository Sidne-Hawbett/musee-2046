<script setup>
import { computed } from 'vue';

// Illustration générée par l'équipe : aucun fichier image à télécharger
// (éco-conception), pictogramme + couleur de la salle + année.
const props = defineProps({
  oeuvre: { type: Object, required: true },
  couleur: { type: String, default: '#2f6f80' },
  grande: { type: Boolean, default: false },
  decorative: { type: Boolean, default: false },
});

const annee = computed(() => props.oeuvre.annee ?? '∅');
</script>

<template>
  <div
    class="illustration"
    :class="[`type-${oeuvre.type}`, { grande }]"
    :style="{ '--teinte': couleur }"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : oeuvre.alt"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <span class="annee" aria-hidden="true">{{ annee }}</span>
    <span class="picto" aria-hidden="true">{{ oeuvre.emoji }}</span>
    <svg class="motif" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 95 Q50 70 100 92 T200 85 V120 H0Z" fill="currentColor" opacity="0.18" />
      <path d="M0 105 Q60 88 120 104 T200 100 V120 H0Z" fill="currentColor" opacity="0.22" />
    </svg>
  </div>
</template>

<style scoped>
.illustration {
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: calc(var(--rayon) - 4px);
  overflow: hidden;
  display: grid;
  place-items: center;
  color: #fff;
  background:
    radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.28), transparent 55%),
    linear-gradient(135deg, var(--teinte), color-mix(in srgb, var(--teinte) 45%, #0d1321));
  isolation: isolate;
}
.type-futur {
  background:
    repeating-linear-gradient(0deg, rgb(255 255 255 / 0.06) 0 1px, transparent 1px 6px),
    radial-gradient(circle at 70% 25%, rgb(255 200 97 / 0.4), transparent 55%),
    linear-gradient(135deg, var(--teinte), color-mix(in srgb, var(--teinte) 35%, #0d1321));
}
.type-jamais {
  background:
    repeating-linear-gradient(45deg, rgb(255 255 255 / 0.07) 0 8px, transparent 8px 16px),
    linear-gradient(135deg, color-mix(in srgb, var(--teinte) 60%, #444), #1b1b2b);
}
.picto {
  font-size: clamp(2.6rem, 9vw, 3.6rem);
  line-height: 1;
  filter: drop-shadow(0 4px 10px rgb(0 0 0 / 0.35));
  z-index: 1;
}
.grande .picto { font-size: clamp(4rem, 14vw, 6.5rem); }
.annee {
  position: absolute;
  top: 0.5rem;
  right: 0.7rem;
  font-weight: 800;
  font-size: 1.05rem;
  letter-spacing: 0.04em;
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
}
.grande .annee { font-size: 1.6rem; }
.motif { position: absolute; inset: auto 0 0 0; width: 100%; height: 45%; color: #fff; }
</style>
