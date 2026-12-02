<script setup>
import { ref } from 'vue';
import { useReglagesStore } from '../stores/reglages.js';
import { useMemoireStore } from '../stores/memoire.js';

const reglages = useReglagesStore();
const memoire = useMemoireStore();
const dialogue = ref(null);
let declencheur = null;

function ouvrir() {
  declencheur = document.activeElement;
  dialogue.value?.showModal();
}
function fermer() {
  dialogue.value?.close();
}
function surFermeture() {
  declencheur?.focus?.();
}
// Clic sur le fond (hors du panneau) : on ferme.
function surClic(e) {
  if (e.target === dialogue.value) fermer();
}
function oublierVisite() {
  if (window.confirm('Effacer votre progression ? Toutes les œuvres redeviendront floues.')) {
    memoire.reinitialiser();
  }
}

defineExpose({ ouvrir, fermer });

const tailles = [100, 125, 150, 175];
const themes = [
  { v: 'auto', t: 'Automatique (selon votre appareil)' },
  { v: 'clair', t: 'Clair' },
  { v: 'sombre', t: 'Sombre' },
  { v: 'contraste', t: 'Contraste élevé' },
];
</script>

<template>
  <dialog
    ref="dialogue"
    class="dialogue-a11y"
    aria-labelledby="titre-a11y"
    @close="surFermeture"
    @click="surClic"
  >
    <div class="interieur">
      <div class="entete">
        <h2 id="titre-a11y">Réglages d'accessibilité</h2>
        <button type="button" class="bouton bouton-petit" @click="fermer">
          Fermer <span aria-hidden="true">✕</span>
        </button>
      </div>
      <p class="aide">Vos choix sont enregistrés sur cet appareil uniquement.</p>

      <fieldset>
        <legend>Taille du texte</legend>
        <div class="choix-ligne">
          <label v-for="t in tailles" :key="t" class="pastille">
            <input v-model.number="reglages.r.taille" type="radio" name="taille" :value="t" />
            <span>{{ t }} %</span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Couleurs</legend>
        <label v-for="t in themes" :key="t.v" class="option">
          <input v-model="reglages.r.theme" type="radio" name="theme" :value="t.v" />
          <span>{{ t.t }}</span>
        </label>
      </fieldset>

      <fieldset>
        <legend>Lecture</legend>
        <label class="option">
          <input v-model="reglages.r.policeLisible" type="checkbox" />
          <span>Police plus lisible (adaptée à la dyslexie)</span>
        </label>
        <label class="option">
          <input v-model="reglages.r.interligne" type="checkbox" />
          <span>Espacer les lignes</span>
        </label>
        <label class="option">
          <input v-model="reglages.r.facileALire" type="checkbox" />
          <span>Mode « facile à lire » : phrases courtes, mots simples</span>
        </label>
      </fieldset>

      <fieldset>
        <legend>Voix</legend>
        <label class="option">
          <input v-model="reglages.r.narrateur" type="checkbox" />
          <span>Voix du Voyageur : un court souvenir raconté avant chaque fiche (sinon, lecture simple)</span>
        </label>
      </fieldset>

      <fieldset>
        <legend>Animations et effets</legend>
        <label class="option">
          <input v-model="reglages.r.couloir3d" type="checkbox" />
          <span>Décor 3D animé sur l'accueil</span>
        </label>
        <p v-if="reglages.r.couloir3d && !reglages.couloir3dActif" class="aide">
          Le décor 3D est automatiquement coupé en contraste élevé ou quand les animations sont réduites.
        </p>
        <label class="option">
          <input v-model="reglages.r.mouvementReduit" type="checkbox" />
          <span>Réduire les animations</span>
        </label>
        <p v-if="reglages.systemeMouvementReduit" class="aide">
          Votre appareil demande déjà moins d'animations : nous le respectons.
        </p>
        <label class="option">
          <input v-model="reglages.r.effacement" type="checkbox" />
          <span>Effet « souvenirs qui s'effacent » (œuvres floues tant qu'elles ne sont pas visitées)</span>
        </label>
        <p v-if="reglages.r.effacement && !reglages.effacementActif" class="aide">
          L'effet est automatiquement coupé en contraste élevé ou quand les animations sont réduites.
        </p>
      </fieldset>

      <div class="actions">
        <button type="button" class="bouton" @click="reglages.reinitialiser()">Réglages par défaut</button>
        <button type="button" class="bouton" @click="oublierVisite">Recommencer la visite</button>
        <button type="button" class="bouton bouton-principal" @click="fermer">Valider</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.dialogue-a11y {
  width: min(36rem, calc(100vw - 2rem));
  max-height: calc(100vh - 2rem);
  padding: 0;
  border: 1px solid var(--bordure);
  border-radius: var(--rayon);
  background: var(--fond-2);
  color: var(--texte);
  box-shadow: 0 20px 60px rgb(0 0 0 / 0.35);
}
.dialogue-a11y::backdrop { background: rgb(0 0 0 / 0.55); }
.interieur { padding: clamp(1rem, 4vw, 1.75rem); }
.entete { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.entete h2 { font-size: 1.5rem; margin: 0; }
.aide { color: var(--texte-doux); font-size: 0.92rem; margin: 0.4rem 0 0.6rem; }
fieldset {
  border: 1px solid var(--bordure);
  border-radius: 10px;
  margin: 1rem 0 0;
  padding: 0.75rem 1rem 1rem;
}
legend { font-weight: 700; padding: 0 0.4rem; }
.option {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.4rem 0;
  cursor: pointer;
}
.option input { width: 1.25rem; height: 1.25rem; margin-top: 0.2em; flex: none; accent-color: var(--accent); }
.choix-ligne { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.pastille { position: relative; cursor: pointer; }
.pastille input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.pastille span {
  display: inline-block;
  min-width: 4.2rem;
  text-align: center;
  padding: 0.45rem 0.8rem;
  border: 1.5px solid var(--bordure);
  border-radius: 999px;
  font-weight: 600;
}
.pastille input:checked + span { background: var(--accent); color: var(--accent-texte); border-color: var(--accent); }
.pastille input:focus-visible + span { outline: 3px solid var(--focus); outline-offset: 3px; }
.actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.25rem; justify-content: flex-end; }
</style>
