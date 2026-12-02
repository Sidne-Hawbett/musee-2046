<script setup>
import { useMemoireStore } from '../stores/memoire.js';
import JaugeMemoire from '../components/JaugeMemoire.vue';

const memoire = useMemoireStore();
</script>

<template>
  <div class="conteneur accueil">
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
          <small>10 œuvres commentées</small>
        </RouterLink>
        <RouterLink to="/frise" class="bouton grand">
          <span aria-hidden="true">🚶</span> Visite libre
          <small>J'explore à mon rythme</small>
        </RouterLink>
      </div>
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
