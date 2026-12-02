<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SiteEntete from './components/SiteEntete.vue';
import SitePied from './components/SitePied.vue';
import PanneauAccessibilite from './components/PanneauAccessibilite.vue';
import MessageFinal from './components/MessageFinal.vue';
import { useMuseeStore } from './stores/musee.js';
import { useReglagesStore } from './stores/reglages.js';
import { useMemoireStore } from './stores/memoire.js';

const route = useRoute();
const router = useRouter();
const musee = useMuseeStore();
useReglagesStore(); // applique les réglages dès le démarrage
const memoire = useMemoireStore();

const panneau = ref(null);
const principal = ref(null);
const annonce = ref('');

musee.charger();

// Changement de page : on annonce le nouveau titre aux lecteurs d'écran et on
// place le focus au début du contenu (sauf au tout premier chargement).
let premierChargement = true;
watch(
  () => route.fullPath,
  async (nouveau, ancien) => {
    if (premierChargement) {
      premierChargement = false;
      return;
    }
    // Simple changement d'ancre ou de paramètre dans la même vue : on ne bouge pas le focus.
    if (route.name === 'visite' || nouveau.split('#')[0] === (ancien || '').split('#')[0]) return;
    await nextTick();
    setTimeout(() => {
      annonce.value = document.title;
      principal.value?.focus({ preventScroll: true });
    }, 60);
  },
);

// Easter egg : le code Konami mène à la salle secrète des 20 ans.
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let position = 0;
function surTouche(e) {
  const cible = e.target;
  if (cible.closest?.('input, textarea, select, [contenteditable]')) return;
  const touche = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  position = touche === KONAMI[position] ? position + 1 : touche === KONAMI[0] ? 1 : 0;
  if (position === KONAMI.length) {
    position = 0;
    router.push('/vingt-ans');
  }
}
onMounted(() => window.addEventListener('keydown', surTouche));
onBeforeUnmount(() => window.removeEventListener('keydown', surTouche));
</script>

<template>
  <a href="#contenu" class="lien-evitement">Aller au contenu</a>
  <SiteEntete @ouvrir-accessibilite="panneau?.ouvrir()" />

  <main id="contenu" ref="principal" tabindex="-1">
    <div v-if="musee.etat === 'erreur'" class="conteneur" role="alert">
      <h1>Les souvenirs n'ont pas pu être chargés</h1>
      <p>Le serveur du musée ne répond pas. Vérifiez votre connexion puis réessayez.</p>
      <button class="bouton bouton-principal" type="button" @click="musee.charger()">Réessayer</button>
    </div>
    <RouterView v-else v-slot="{ Component, route: r }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="r.path" />
      </Transition>
    </RouterView>
  </main>

  <SitePied />
  <PanneauAccessibilite ref="panneau" />
  <MessageFinal v-if="memoire.complete && !memoire.messageFinalVu" />

  <p class="visuellement-cache" aria-live="polite" aria-atomic="true">{{ annonce }}</p>
</template>
