<script setup>
import { computed, watchEffect } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import { definirTitre } from '../router.js';
import CarteOeuvre from '../components/CarteOeuvre.vue';

const props = defineProps({ id: { type: String, required: true } });
const musee = useMuseeStore();

const salle = computed(() => musee.salle(props.id));
const oeuvres = computed(() => musee.oeuvresDeSalle(props.id));

watchEffect(() => {
  if (salle.value) definirTitre(`Salle ${salle.value.nom}`);
});
</script>

<template>
  <div class="conteneur">
    <p v-if="musee.etat !== 'pret'" class="etat-chargement" role="status">Chargement de la salle…</p>

    <template v-else-if="salle">
      <nav class="fil-ariane" aria-label="Fil d'Ariane">
        <ol>
          <li><RouterLink to="/">Accueil</RouterLink></li>
          <li><RouterLink to="/salles">Plan du musée</RouterLink></li>
          <li aria-current="page">{{ salle.nom }}</li>
        </ol>
      </nav>

      <header class="entete" :style="{ '--teinte': salle.couleur }">
        <span class="emoji" aria-hidden="true">{{ salle.emoji }}</span>
        <div>
          <p class="surtitre">{{ salle.speciale ? 'Salle spéciale' : 'Salle thématique' }}</p>
          <h1>{{ salle.nom }}</h1>
          <p class="chapeau">{{ salle.description }}</p>
        </div>
      </header>

      <h2 class="visuellement-cache">Œuvres de la salle</h2>
      <ul class="grille-cartes">
        <li v-for="o in oeuvres" :key="o.id"><CarteOeuvre :oeuvre="o" /></li>
      </ul>
    </template>

    <template v-else>
      <h1>Salle introuvable</h1>
      <p>Cette salle n'existe pas. <RouterLink to="/salles">Retour au plan du musée</RouterLink></p>
    </template>
  </div>
</template>

<style scoped>
.entete {
  display: flex;
  gap: 1.25rem;
  align-items: flex-start;
  border-left: 8px solid var(--teinte);
  padding-left: 1.25rem;
  margin-bottom: 2rem;
}
.emoji { font-size: clamp(2.5rem, 8vw, 4rem); line-height: 1; }
ul { list-style: none; }
</style>
