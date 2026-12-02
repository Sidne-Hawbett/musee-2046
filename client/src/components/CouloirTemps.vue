<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

// Décor 3D : un « couloir du temps » où l'on avance à travers des cadres datés de 2006 à
// 2046 (teinte turquoise = réel, ambre = futur). Pur CSS 3D piloté par une seule boucle
// requestAnimationFrame : 14 éléments, des transformations GPU, aucune librairie.
// Purement décoratif (aria-hidden). Pause automatique hors écran / onglet masqué.
// Le composant n'est même pas affiché si les animations sont réduites ou en contraste élevé.
const NB = 14; // cadres visibles
const PAS = 120; // distance entre deux cadres (px)
const TOTAL = NB * PAS;
const VITESSE_BASE = 70; // px/s
const VITESSE_SURVOL = 150;
const VITESSE_WARP = 780;

const scene = ref(null);
let cadres = [];
let etiquettes = [];
let dernierN = new Array(NB).fill(null);
let d = 0; // distance parcourue
let vitesse = VITESSE_BASE;
let cibleVitesse = VITESSE_BASE;
let cible = { x: 0, y: 0 };
let courant = { x: 0, y: 0 };
let raf = 0;
let dernier = 0;
let visible = true;

const annee = (n) => 2006 + 2 * (((n % 21) + 21) % 21);

function teinte(a) {
  // turquoise jusqu'à 2026, ambre après, mélange autour de 2026
  if (a < 2026) return '94 224 208';
  if (a > 2026) return '255 200 97';
  return '255 255 255';
}

function surPointeur(e) {
  const r = scene.value?.getBoundingClientRect();
  if (!r) return;
  cible = {
    x: ((e.clientX - r.left) / r.width - 0.5) * 2,
    y: ((e.clientY - r.top) / r.height - 0.5) * 2,
  };
}
const entre = () => { cibleVitesse = VITESSE_SURVOL; };
const sort = () => { cibleVitesse = VITESSE_BASE; cible = { x: 0, y: 0 }; };
const warpDebut = () => { cibleVitesse = VITESSE_WARP; };
const warpFin = () => { cibleVitesse = VITESSE_SURVOL; };

function image(t) {
  raf = requestAnimationFrame(image);
  if (!visible || document.hidden) { dernier = 0; return; }
  const dt = dernier ? Math.min((t - dernier) / 1000, 0.05) : 0;
  dernier = t;

  vitesse += (cibleVitesse - vitesse) * Math.min(dt * 4, 1);
  d += vitesse * dt;
  courant.x += (cible.x - courant.x) * 0.07;
  courant.y += (cible.y - courant.y) * 0.07;

  const s = scene.value;
  s.style.setProperty('--rx', `${(-courant.y * 6).toFixed(2)}deg`);
  s.style.setProperty('--ry', `${(courant.x * 9).toFixed(2)}deg`);
  s.style.setProperty('--sol', `${(d % 60).toFixed(1)}px`);

  const m = Math.floor(d / PAS);
  for (let i = 0; i < NB; i++) {
    const n = m + ((((i - m) % NB) + NB) % NB);
    const distance = n * PAS - d; // ∈ (-PAS, TOTAL - PAS]
    const el = cadres[i];
    el.style.transform = `translateZ(${(-distance).toFixed(1)}px)`;
    const devant = Math.min(1, Math.max(0, 1 + distance / PAS)); // disparaît en passant la caméra
    const loin = Math.min(1, Math.max(0, (TOTAL - PAS - distance) / (3 * PAS) + 0.15)); // apparaît au loin
    el.style.opacity = (devant * loin).toFixed(2);
    if (dernierN[i] !== n) {
      dernierN[i] = n;
      const a = annee(n);
      etiquettes[i].textContent = a;
      el.style.setProperty('--c', teinte(a));
    }
  }
}

let observateur;
onMounted(() => {
  const s = scene.value;
  cadres = [...s.querySelectorAll('.cadre')];
  etiquettes = cadres.map((c) => c.querySelector('.an'));
  window.addEventListener('pointermove', surPointeur, { passive: true });
  if ('IntersectionObserver' in window) {
    observateur = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    observateur.observe(s);
  }
  raf = requestAnimationFrame(image);
});
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', surPointeur);
  observateur?.disconnect();
  cancelAnimationFrame(raf);
});
</script>

<template>
  <div
    ref="scene"
    class="scene"
    aria-hidden="true"
    @pointerenter="entre"
    @pointerleave="sort"
    @pointerdown="warpDebut"
    @pointerup="warpFin"
    @pointercancel="warpFin"
  >
    <div class="sol"></div>
    <div class="tunnel">
      <span v-for="i in NB" :key="i" class="cadre"><span class="an"></span></span>
    </div>
    <span class="etiquette debut">2006 · réel</span>
    <span class="etiquette fin">futur · 2046</span>
    <span class="indice">Maintenez pour accélérer</span>
  </div>
</template>

<style scoped>
.scene {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  max-height: 26rem;
  perspective: 560px;
  perspective-origin: 50% 50%;
  overflow: hidden;
  border-radius: var(--rayon);
  border: 1px solid var(--bordure);
  background:
    radial-gradient(ellipse at 50% 50%, rgb(255 200 97 / 0.16), transparent 38%),
    radial-gradient(ellipse at 50% 50%, rgb(94 224 208 / 0.2), transparent 62%),
    #070b15;
  cursor: grab;
  touch-action: pan-y;
  --rx: 0deg;
  --ry: 0deg;
  --sol: 0px;
}
.scene:active { cursor: grabbing; }
.tunnel {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transform: rotateX(var(--rx)) rotateY(var(--ry));
  /* Pas de filter ici : il aplatirait la 3D (preserve-3d). */
}
.cadre {
  --c: 94 224 208;
  position: absolute;
  left: 50%;
  top: 50%;
  width: 60%;
  height: 60%;
  margin: -30% 0 0 -30%;
  border: 2px solid rgb(var(--c));
  border-radius: 8px;
  box-shadow: 0 0 20px rgb(var(--c) / 0.5), inset 0 0 22px rgb(var(--c) / 0.18);
  will-change: transform, opacity;
}
.an {
  position: absolute;
  top: -1.55em;
  left: 0;
  font: 800 0.95rem/1 var(--police);
  letter-spacing: 0.12em;
  color: rgb(var(--c));
  text-shadow: 0 0 10px rgb(var(--c) / 0.8);
  font-variant-numeric: tabular-nums;
}
/* Sol quadrillé qui défile à la vitesse du voyage */
.sol {
  position: absolute;
  left: -60%;
  width: 220%;
  bottom: -20%;
  height: 90%;
  transform-origin: 50% 100%;
  transform: rotateX(72deg);
  background:
    repeating-linear-gradient(0deg, rgb(94 224 208 / 0.35) 0 1px, transparent 1px 60px),
    repeating-linear-gradient(90deg, rgb(94 224 208 / 0.22) 0 1px, transparent 1px 60px);
  background-position: 0 var(--sol);
  mask-image: linear-gradient(to top, #000, transparent 85%);
  -webkit-mask-image: linear-gradient(to top, #000, transparent 85%);
}
.etiquette {
  position: absolute;
  bottom: 0.7rem;
  font-weight: 800;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  color: #eef1f7;
  background: rgb(0 0 0 / 0.6);
  padding: 0.15em 0.65em;
  border-radius: 999px;
  z-index: 2;
}
.debut { left: 0.8rem; color: #5ee0d0; }
.fin { right: 0.8rem; color: #ffc861; }
.indice {
  position: absolute;
  top: 0.7rem;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.75rem;
  color: #b4bccd;
  background: rgb(0 0 0 / 0.5);
  padding: 0.1em 0.6em;
  border-radius: 999px;
  z-index: 2;
  white-space: nowrap;
}
@media (hover: none) { .indice { content: none; } }
</style>
