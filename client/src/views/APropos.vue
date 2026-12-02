<script setup>
import { useMuseeStore, anneeTexte } from '../stores/musee.js';

const musee = useMuseeStore();
</script>

<template>
  <div class="conteneur texte">
    <h1>À propos du Musée 2046</h1>

    <section aria-labelledby="concept">
      <h2 id="concept">Le concept</h2>
      <p>
        Dans le récit de la Nuit de l'Info 2026, une IA nous a projetés en 2046. De retour en
        2026, nous devons créer « notre musée des réussites de l'Humanité » avant que nos
        souvenirs du futur ne s'effacent.
      </p>
      <p>
        Notre parti pris : le futur exposé est une <strong>anticipation plausible</strong>, pas
        de la science-fiction de cinéma. Chaque invention de 2046 part d'une technologie réelle
        de 2026, citée avec sa source. Les années du futur, elles, sont fictives.
      </p>
    </section>

    <section aria-labelledby="equipe">
      <h2 id="equipe">L'équipe</h2>
      <p>Un seul participant a conçu, développé, rédigé et testé ce musée pendant la nuit : Mohamed Mahmoud Hawbett.</p>
    </section>

    <section aria-labelledby="images">
      <h2 id="images">Images</h2>
      <p>
        Les illustrations sont créées par l'équipe (pictogrammes et dégradés générés dans le
        navigateur) : aucune image protégée par le droit d'auteur n'est utilisée, ce qui allège
        aussi le poids des pages. Les films ne sont cités que par leur titre, sans reprendre
        d'images ni de personnages.
      </p>
    </section>

    <section aria-labelledby="sources">
      <h2 id="sources">Sources des œuvres</h2>
      <p>Chaque œuvre réelle et chaque « origine en 2026 » s'appuie sur au moins une source.</p>
      <p v-if="musee.etat !== 'pret'" role="status">Chargement…</p>
      <ul v-else class="liste-sources">
        <li v-for="o in musee.oeuvres" :key="o.id">
          <h3>
            <RouterLink :to="`/oeuvres/${o.id}`">{{ o.titre }}</RouterLink>
            <span class="annee">({{ anneeTexte(o) }})</span>
          </h3>
          <ul>
            <li v-for="s in o.sources" :key="s.url">
              <a :href="s.url" target="_blank" rel="noopener noreferrer">
                {{ s.titre }}<span class="visuellement-cache"> (nouvel onglet)</span>
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <section aria-labelledby="technique">
      <h2 id="technique">Sous le capot</h2>
      <p>
        React, Vite, Zustand, React Router côté interface ; Node.js, Express et SQLite côté serveur. Aucun
        cookie, aucun compte, aucune donnée personnelle : seuls vos réglages et votre
        progression sont gardés dans votre navigateur. Code sous licence MIT.
      </p>
      <p><RouterLink to="/accessibilite">Lire la déclaration d'accessibilité</RouterLink></p>
    </section>
  </div>
</template>

<style scoped>
.texte { max-width: 52rem; }
section { margin-top: 2rem; }
.liste-sources, .liste-sources ul { padding-left: 1.25rem; }
.liste-sources { list-style: none; padding: 0; }
.liste-sources > li { margin-bottom: 1rem; }
.liste-sources h3 { font-size: 1.05rem; margin-bottom: 0.2rem; }
.annee { color: var(--texte-doux); font-weight: 500; margin-left: 0.4rem; }
</style>
