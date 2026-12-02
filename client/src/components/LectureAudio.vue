<script setup>
import { ref, computed, onBeforeUnmount, watch } from 'vue';

// Lecture à voix haute avec l'API Web Speech du navigateur (gratuit, rien côté serveur).
const props = defineProps({
  texte: { type: String, required: true },
  libelle: { type: String, default: 'Écouter cette fiche' },
});

const disponible = typeof window !== 'undefined' && 'speechSynthesis' in window;
const enCours = ref(false);
const enPause = ref(false);

function choisirVoix() {
  const voix = window.speechSynthesis.getVoices();
  return voix.find((v) => v.lang?.toLowerCase().startsWith('fr')) || null;
}

function lire() {
  if (!disponible) return;
  arreter();
  const u = new SpeechSynthesisUtterance(props.texte);
  u.lang = 'fr-FR';
  const voix = choisirVoix();
  if (voix) u.voice = voix;
  u.rate = 0.95;
  u.onend = u.onerror = () => {
    enCours.value = false;
    enPause.value = false;
  };
  enCours.value = true;
  window.speechSynthesis.speak(u);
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
  window.speechSynthesis.cancel();
  enCours.value = false;
  enPause.value = false;
}

watch(() => props.texte, arreter);
onBeforeUnmount(arreter);

const statut = computed(() =>
  enCours.value ? (enPause.value ? 'Lecture en pause' : 'Lecture en cours') : '',
);
</script>

<template>
  <div v-if="disponible" class="audio" role="group" :aria-label="libelle">
    <button v-if="!enCours" type="button" class="bouton" @click="lire">
      <span aria-hidden="true">🔊</span> {{ libelle }}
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
