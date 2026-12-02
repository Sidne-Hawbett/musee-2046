<script setup>
import { computed } from 'vue';
import { useMemoireStore } from '../stores/memoire.js';
import { useMuseeStore } from '../stores/musee.js';
import { useReglagesStore } from '../stores/reglages.js';
import { useInteretsStore } from '../stores/interets.js';
import JaugeMemoire from '../components/JaugeMemoire.vue';
import LectureAudio from '../components/LectureAudio.vue';
import CouloirTemps from '../components/CouloirTemps.vue';

const memoire = useMemoireStore();
const musee = useMuseeStore();
const reglages = useReglagesStore();
const interets = useInteretsStore();

// Libellés courts des centres d'intérêt
const COURTS = {
  climat: 'Climat', sante: 'Santé', espace: 'Espace', numerique: 'Numérique',
  societe: 'Société', insolite: 'Insolite', 'science-fiction': 'Science-fiction',
};

// Le mot de la fin du Voyageur remplace l'intro quand tous les souvenirs sont restaurés.
const segmentsRecit = computed(() =>
  memoire.complete && musee.recit.fin ? [musee.recit.fin] : musee.recit.intro,
);
</script>

<template>
  <div class="conteneur accueil">
    <div class="heros-grille" :class="{ avec3d: reglages.couloir3dActif }">
    <section class="heros" aria-labelledby="titre-accueil">
      <p class="surtitre">Nuit de l'Info 2026 · 20<sup>e</sup> édition</p>
      <h1 id="titre-accueil">Musée 2046 : les réussites de l'Humanité</h1>
      <p class="chapeau">
        Une IA nous a projetés en 2046. De retour en 2026, nous avons quelques heures pour
        exposer ce que nous avons vu, <strong>avant que nos souvenirs du futur ne s'effacent</strong>.
      </p>
      <p class="promesse">
        40 ans d'inventions, de 2006 à 2046 : le réel jusqu'en 2026, puis un futur
        <em>plausible</em>, où chaque invention part d'une technologie qui existe déjà.
      </p>

      <div class="entrees">
        <RouterLink to="/visite-guidee" class="bouton bouton-principal grand">
          <span aria-hidden="true">🧭</span> Visite guidée
          <small>8 à 10 œuvres commentées</small>
        </RouterLink>
        <RouterLink to="/frise" class="bouton grand">
          <span aria-hidden="true">🚶</span> Visite libre
          <small>J'explore à mon rythme</small>
        </RouterLink>
      </div>
    </section>
    <CouloirTemps v-if="reglages.couloir3dActif" class="decor" />
    </div>

    <section class="interets panneau" aria-labelledby="titre-interets">
      <h2 id="titre-interets">Qu'est-ce qui vous passionne ?</h2>
      <p class="aide">
        Facultatif. Les salles choisies passent en tête du plan, la frise les met en avant et
        la visite guidée est composée de leurs œuvres. Vos choix restent sur cet appareil.
      </p>
      <form @submit.prevent>
        <fieldset>
          <legend class="visuellement-cache">Choisissez vos centres d'intérêt</legend>
          <div class="chips">
            <label v-for="s in musee.salles" :key="s.id" class="chip">
              <input
                type="checkbox"
                :checked="interets.estChoisie(s.id)"
                @change="interets.basculer(s.id)"
              />
              <span><span aria-hidden="true">{{ s.emoji }}</span> {{ COURTS[s.id] || s.nom }}</span>
            </label>
          </div>
        </fieldset>
        <div class="actions-interets">
          <button type="button" class="bouton bouton-petit" @click="interets.passer()">Passer</button>
          <button v-if="interets.actif" type="button" class="bouton bouton-petit" @click="interets.effacer()">
            Tout décocher
          </button>
        </div>
        <p class="statut-interets" role="status" aria-live="polite">
          <template v-if="interets.actif">
            {{ interets.salles.length }} centre{{ interets.salles.length > 1 ? 's' : '' }} d'intérêt
            choisi{{ interets.salles.length > 1 ? 's' : '' }} : {{ interets.noms.join(', ') }}.
          </template>
          <template v-else-if="interets.passe">Pas de préférence : tout le musée est présenté.</template>
        </p>
      </form>
    </section>

    <section v-if="segmentsRecit.length" class="recit panneau" aria-labelledby="titre-recit">
      <p class="surtitre">Le Voyageur raconte</p>
      <h2 id="titre-recit">{{ memoire.complete ? 'Merci, vous m\'avez tout rendu' : 'Le récit du retour de 2046' }}</h2>
      <p v-for="(p, i) in segmentsRecit" :key="i" class="phrase">{{ p }}</p>
      <LectureAudio :segments="segmentsRecit" libelle="Écouter le Voyageur" />
    </section>

    <section class="memoire panneau" aria-labelledby="titre-memoire">
      <h2 id="titre-memoire">Vos souvenirs s'effacent</h2>
      <p>
        Les œuvres que vous n'avez pas visitées apparaissent floues. Ouvrez-les pour les
        restaurer et faire monter la jauge jusqu'à 100 %.
      </p>
      <JaugeMemoire />
      <p v-if="memoire.nombre === 0" class="aide">Aucun souvenir restauré pour l'instant.</p>
    </section>

    <section class="trois" aria-labelledby="titre-explorer">
      <h2 id="titre-explorer">Par où commencer ?</h2>
      <ul class="grille-cartes">
        <li class="panneau">
          <h3><RouterLink to="/frise">La frise 2006–2046</RouterLink></h3>
          <p>Le couloir central du musée : le réel d'abord, puis le futur plausible.</p>
        </li>
        <li class="panneau">
          <h3><RouterLink to="/salles">Le plan du musée</RouterLink></h3>
          <p>7 salles : climat, santé, espace, numérique, société, insolite et science-fiction.</p>
        </li>
        <li class="panneau">
          <h3><RouterLink to="/recherche">Rechercher</RouterLink></h3>
          <p>Trouvez une œuvre par mot-clé, par salle ou par période.</p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.heros-grille { display: grid; gap: 1.5rem; align-items: center; }
@media (min-width: 60rem) {
  .heros-grille.avec3d { grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); }
}
.decor { margin-block: 0 1rem; }
.interets { margin-block: 0 1.5rem; }
.interets fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
.chips { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0.75rem 0; }
.chip { position: relative; cursor: pointer; }
.chip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
.chip > span {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  min-height: 44px;
  padding: 0.5rem 1rem;
  border: 2px solid var(--bordure);
  border-radius: 999px;
  background: var(--fond);
  font-weight: 600;
  transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease;
}
.chip:hover > span { transform: translateY(-2px); border-color: var(--accent); }
.chip input:checked + span { background: var(--accent); border-color: var(--accent); color: var(--accent-texte); }
.chip input:checked + span::after { content: ' ✓'; font-weight: 800; }
.chip input:focus-visible + span { outline: 3px solid var(--focus); outline-offset: 3px; }
.actions-interets { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.statut-interets { min-height: 1.6em; margin: 0.6rem 0 0; font-weight: 600; }
.interets .aide { color: var(--texte-doux); margin-bottom: 0; }
.recit { margin-block: 0 1.5rem; border-left: 6px solid var(--futur); }
.recit .phrase { font-style: italic; font-size: 1.1rem; }
.heros { padding-block: clamp(1rem, 5vw, 3rem); }
.heros h1 { max-width: 18ch; }
.promesse { color: var(--texte-doux); }
.entrees { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1.5rem; }
.grand {
  flex-direction: column;
  gap: 0.1rem;
  min-width: min(100%, 16rem);
  padding: 1rem 1.5rem;
  font-size: 1.2rem;
  border-radius: var(--rayon);
}
.grand small { font-weight: 500; font-size: 0.9rem; opacity: 0.9; }
.memoire { margin-block: 1rem 2.5rem; }
.trois h2 { margin-bottom: 1rem; }
.trois li h3 { margin-bottom: 0.4rem; }
.trois li p { margin: 0; color: var(--texte-doux); }
.aide { font-size: 0.9rem; color: var(--texte-doux); margin: 0.5rem 0 0; }
</style>
