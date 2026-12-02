<script setup>
import { computed } from 'vue';
import { useMuseeStore, LIBELLES_TYPE, anneeTexte } from '../stores/musee.js';
import { useMemoireStore } from '../stores/memoire.js';
import { useReglagesStore } from '../stores/reglages.js';
import { useInteretsStore } from '../stores/interets.js';
import IllustrationOeuvre from './IllustrationOeuvre.vue';

const props = defineProps({ oeuvre: { type: Object, required: true } });

const musee = useMuseeStore();
const memoire = useMemoireStore();
const reglages = useReglagesStore();
const interets = useInteretsStore();

// Mise en avant (F15) : l'œuvre appartient à une salle choisie. Texte « Pour vous » + bordure,
// jamais la couleur seule.
const pourVous = computed(() => interets.estChoisie(props.oeuvre.salle));
const salle = computed(() => musee.salle(props.oeuvre.salle));
const visitee = computed(() => memoire.estVisitee(props.oeuvre.id));
// Œuvre « effacée » : non visitée et effet actif. Seule l'illustration est brouillée ;
// le titre et le texte restent toujours lisibles.
const effacee = computed(() => !visitee.value && reglages.effacementActif);
</script>

<template>
  <article v-incline class="carte" :class="{ effacee, 'pour-vous': pourVous }">
    <div class="vignette">
      <IllustrationOeuvre :oeuvre="oeuvre" :couleur="salle?.couleur" decorative />
      <span v-if="effacee" class="glitch" aria-hidden="true"></span>
    </div>
    <div class="corps">
      <p class="meta">
        <span :class="['badge', `badge-${oeuvre.type}`]">{{ LIBELLES_TYPE[oeuvre.type] }}</span>
        <span class="annee">{{ anneeTexte(oeuvre) }}</span>
      </p>
      <h3>
        <RouterLink :to="`/oeuvres/${oeuvre.id}`" class="lien-carte">
          {{ oeuvre.titre }}<span v-if="pourVous" class="visuellement-cache"> (dans vos centres d'intérêt)</span><span v-if="effacee" class="visuellement-cache"> (souvenir à restaurer)</span>
          <span v-else-if="visitee" class="visuellement-cache"> (déjà visitée)</span>
        </RouterLink>
      </h3>
      <p class="etat" aria-hidden="true">
        <template v-if="pourVous">★ Pour vous · </template>
        <template v-if="visitee">✔ Restaurée</template>
        <template v-else-if="effacee">◌ Souvenir effacé</template>
        <template v-else>◌ À découvrir</template>
      </p>
    </div>
  </article>
</template>

<style scoped>
.carte {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--fond-2);
  border: 1px solid var(--bordure);
  border-radius: var(--rayon);
  overflow: hidden;
  box-shadow: var(--ombre);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.carte:hover, .carte:focus-within { transform: translateY(-3px); border-color: var(--accent); }
.vignette { position: relative; padding: 0.6rem 0.6rem 0; }
.corps { padding: 0.9rem 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.3rem; flex: 1; }
.meta { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin: 0; }
.annee { font-weight: 700; color: var(--texte-doux); font-variant-numeric: tabular-nums; }
h3 { margin: 0; font-size: 1.1rem; }
.lien-carte { color: var(--texte); text-decoration: none; }
/* Toute la carte est cliquable, mais un seul lien reste dans l'ordre de tabulation */
.lien-carte::after { content: ''; position: absolute; inset: 0; z-index: 2; }
.lien-carte:focus-visible { outline: none; }
.carte:has(.lien-carte:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
.etat { margin: auto 0 0; padding-top: 0.4rem; font-size: 0.9rem; color: var(--texte-doux); font-weight: 600; }

/* Souvenir effacé : l'illustration est floue et « glitchée », jamais le texte */
.effacee .vignette > :first-child { filter: blur(5px) saturate(0.5) contrast(1.1); transform: scale(1.03); }
.effacee { border-style: dashed; }
.pour-vous { border-color: var(--accent); border-width: 2px; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent), var(--ombre); }
.glitch {
  position: absolute;
  inset: 0.6rem 0.6rem 0;
  pointer-events: none;
  border-radius: calc(var(--rayon) - 4px);
  background:
    repeating-linear-gradient(0deg, rgb(255 255 255 / 0.1) 0 2px, transparent 2px 5px),
    linear-gradient(90deg, rgb(255 0 90 / 0.18), transparent 40%, rgb(0 220 255 / 0.18));
  mix-blend-mode: screen;
  animation: glitch 2.8s steps(1, end) infinite;
}
@keyframes glitch {
  0%, 100% { transform: translate(0, 0); clip-path: inset(0); }
  20% { transform: translate(-4px, 1px); clip-path: inset(10% 0 55% 0); }
  22% { transform: translate(4px, -1px); clip-path: inset(60% 0 8% 0); }
  24% { transform: translate(0, 0); clip-path: inset(0); }
  70% { transform: translate(3px, 0); clip-path: inset(35% 0 35% 0); }
  72% { transform: translate(0, 0); clip-path: inset(0); }
}
</style>
