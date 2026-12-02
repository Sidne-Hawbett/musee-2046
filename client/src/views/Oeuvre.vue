<script setup>
import { computed, watchEffect, watch, ref } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import { useMemoireStore } from '../stores/memoire.js';
import { definirTitre } from '../router.js';
import FicheOeuvre from '../components/FicheOeuvre.vue';

const props = defineProps({ id: { type: String, required: true } });
const musee = useMuseeStore();
const memoire = useMemoireStore();

const oeuvre = computed(() => musee.oeuvre(props.id));
const salle = computed(() => (oeuvre.value ? musee.salle(oeuvre.value.salle) : null));

// Première ouverture ? On le note avant de restaurer, pour animer la restauration.
const premiereOuverture = ref(false);
watch(
  () => [props.id, musee.etat],
  () => {
    premiereOuverture.value = musee.etat === 'pret' && !memoire.estVisitee(props.id);
  },
  { immediate: true, flush: 'sync' },
);

// Ouvrir une fiche restaure le souvenir.
watchEffect(() => {
  if (oeuvre.value) {
    memoire.visiter(oeuvre.value.id);
    definirTitre(oeuvre.value.titre);
  }
});

// Œuvre précédente / suivante dans la même salle
const voisines = computed(() => {
  if (!oeuvre.value) return {};
  const liste = musee.oeuvresDeSalle(oeuvre.value.salle);
  const i = liste.findIndex((o) => o.id === oeuvre.value.id);
  return { prec: liste[i - 1], suiv: liste[i + 1] };
});
</script>

<template>
  <div class="conteneur">
    <p v-if="musee.etat !== 'pret'" class="etat-chargement" role="status">Restauration du souvenir…</p>

    <template v-else-if="oeuvre">
      <nav class="fil-ariane" aria-label="Fil d'Ariane">
        <ol>
          <li><RouterLink to="/">Accueil</RouterLink></li>
          <li><RouterLink to="/salles">Plan du musée</RouterLink></li>
          <li v-if="salle"><RouterLink :to="`/salles/${salle.id}`">{{ salle.nom }}</RouterLink></li>
          <li aria-current="page">{{ oeuvre.titre }}</li>
        </ol>
      </nav>

      <FicheOeuvre :key="oeuvre.id" :oeuvre="oeuvre" :restauration="premiereOuverture" />

      <nav class="voisines" aria-label="Œuvres de la même salle">
        <RouterLink v-if="voisines.prec" :to="`/oeuvres/${voisines.prec.id}`" class="bouton">
          <span aria-hidden="true">←</span> {{ voisines.prec.titre }}
        </RouterLink>
        <span v-else></span>
        <RouterLink v-if="voisines.suiv" :to="`/oeuvres/${voisines.suiv.id}`" class="bouton">
          {{ voisines.suiv.titre }} <span aria-hidden="true">→</span>
        </RouterLink>
      </nav>
    </template>

    <template v-else>
      <h1>Œuvre introuvable</h1>
      <p>Ce souvenir est introuvable. <RouterLink to="/frise">Retour à la frise</RouterLink></p>
    </template>
  </div>
</template>

<style scoped>
.voisines {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--bordure);
}
</style>
