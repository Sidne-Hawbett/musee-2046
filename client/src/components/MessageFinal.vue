<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useMemoireStore } from '../stores/memoire.js';
import { useMuseeStore } from '../stores/musee.js';
import LectureAudio from './LectureAudio.vue';

const memoire = useMemoireStore();
const musee = useMuseeStore();
const router = useRouter();
const dialogue = ref(null);

onMounted(() => dialogue.value?.showModal());

function fermer() {
  memoire.messageFinalVu = true;
}
function allerSalleSecrete() {
  memoire.messageFinalVu = true;
  router.push('/vingt-ans');
}
</script>

<template>
  <dialog ref="dialogue" class="final" aria-labelledby="titre-final" @close="fermer">
    <p class="surtitre">Mémoire restaurée à 100 %</p>
    <h2 id="titre-final">Nos souvenirs du futur sont sauvés !</h2>
    <p>
      Grâce à vous, les 40 ans de réussites de l'Humanité ne s'effaceront pas. En 2046, l'IA
      qui nous avait projetés dans le futur nous laisse un dernier message :
    </p>
    <blockquote>
      « Le futur que vous venez de voir n'est pas écrit. Chaque invention de cette exposition
      est partie d'une idée de 2026. La prochaine pourrait être la vôtre. »
    </blockquote>
    <p>Une salle secrète vient de s'ouvrir…</p>
    <LectureAudio :segments="[musee.recit.fin]" libelle="Écouter le Voyageur" />
    <div class="actions">
      <button type="button" class="bouton bouton-principal" @click="allerSalleSecrete">
        Entrer dans la salle secrète
      </button>
      <RouterLink to="/quiz" class="bouton" @click="fermer">Faire le quiz de sortie</RouterLink>
      <button type="button" class="bouton" @click="dialogue.close()">Fermer</button>
    </div>
  </dialog>
</template>

<style scoped>
.final {
  width: min(34rem, calc(100vw - 2rem));
  border: 2px solid var(--accent);
  border-radius: var(--rayon);
  background: var(--fond-2);
  color: var(--texte);
  padding: clamp(1.25rem, 4vw, 2rem);
}
.final::backdrop { background: rgb(0 0 0 / 0.6); }
blockquote {
  margin: 1rem 0;
  padding: 0.75rem 1rem;
  border-left: 4px solid var(--futur);
  background: var(--fond-3);
  border-radius: 0 8px 8px 0;
  font-style: italic;
}
.actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
</style>
