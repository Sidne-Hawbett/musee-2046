<script setup>
import { ref, computed, onBeforeUnmount, watch } from 'vue';
import { useReglagesStore } from '../stores/reglages.js';

// Lecture à voix haute avec l'API Web Speech du navigateur (gratuit, rien côté serveur).
// Mode « Voyageur » : voix un peu plus grave et plus lente, phrases dites une à une avec
// de courtes pauses, comme un narrateur qui se souvient.
const props = defineProps({
  // Liste de phrases/paragraphes à lire dans l'ordre.
  segments: { type: Array, required: true },
  libelle: { type: String, default: 'Écouter cette fiche' },
});

const reglages = useReglagesStore();
const disponible = typeof window !== 'undefined' && 'speechSynthesis' in window;
const enCours = ref(false);
const enPause = ref(false);
let identifiant = 0; // permet d'ignorer les fins de lecture d'une lecture annulée

function choisirVoix() {
  const voix = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('fr'));
  // On préfère une voix « naturelle » quand le navigateur en propose.
  return voix.find((v) => /natural|online|google/i.test(v.name)) || voix[0] || null;
}

// Découpe en phrases : plus fiable (certains navigateurs coupent les longs textes).
function phrases(textes) {
  return textes
    .flatMap((t) => String(t).match(/[^.!?…]+[.!?…]*/g) || [])
    .map((p) => p.trim())
    .filter(Boolean);
}

function lire() {
  if (!disponible) return;
  arreter();
  const moi = ++identifiant;
  const liste = phrases(props.segments);
  const voyageur = reglages.r.narrateur;
  const voix = choisirVoix();
  enCours.value = true;

  liste.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = 'fr-FR';
    if (voix) u.voice = voix;
    u.rate = voyageur ? 0.88 : 0.95;
    u.pitch = voyageur ? 0.85 : 1;
    const derniere = i === liste.length - 1;
    u.onend = u.onerror = () => {
      if (moi !== identifiant) return;
      if (derniere) {
        enCours.value = false;
        enPause.value = false;
      }
    };
    window.speechSynthesis.speak(u);
  });
}

function pauseReprise() {
  if (!enCours.value) return;
  if (enPause.value) {
    window.speechSynthesis.resume();
    enPause.value = false;
  } else {
    window.speechSynthesis.pause();
    enPause.value = true;
  }
}

function arreter() {
  if (!disponible) return;
  identifiant++;
  window.speechSynthesis.cancel();
  enCours.value = false;
  enPause.value = false;
}

watch(() => props.segments, arreter);
onBeforeUnmount(arreter);

const statut = computed(() =>
  enCours.value ? (enPause.value ? 'Lecture en pause' : 'Lecture en cours') : '',
);
</script>

<template>
  <div v-if="disponible" class="audio" role="group" :aria-label="libelle">
    <button v-if="!enCours" type="button" class="bouton" @click="lire">
      <span aria-hidden="true">🎙️</span> {{ libelle }}
    </button>
    <template v-else>
      <button type="button" class="bouton" @click="pauseReprise">
        <span aria-hidden="true">{{ enPause ? '▶' : '⏸' }}</span>
        {{ enPause ? 'Reprendre' : 'Pause' }}
      </button>
      <button type="button" class="bouton" @click="arreter">
        <span aria-hidden="true">⏹</span> Arrêter
      </button>
    </template>
    <span class="visuellement-cache" role="status">{{ statut }}</span>
  </div>
  <p v-else class="aide">La lecture audio n'est pas disponible dans ce navigateur.</p>
</template>

<style scoped>
.audio { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.aide { color: var(--texte-doux); font-size: 0.9rem; }
</style>
