<script setup>
import { ref, computed } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import CarteOeuvre from '../components/CarteOeuvre.vue';

const musee = useMuseeStore();

const requete = ref('');
const salle = ref('');
const periode = ref('');

// Recherche insensible à la casse et aux accents
const normaliser = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PERIODES = {
  reel: (o) => o.type === 'reel',
  futur: (o) => o.type === 'futur',
  jamais: (o) => o.type === 'jamais',
  '2006-2015': (o) => o.annee && o.annee >= 2006 && o.annee <= 2015,
  '2016-2026': (o) => o.annee && o.annee >= 2016 && o.annee <= 2026,
  '2027-2036': (o) => o.annee && o.annee >= 2027 && o.annee <= 2036,
  '2037-2046': (o) => o.annee && o.annee >= 2037 && o.annee <= 2046,
};

const resultats = computed(() => {
  const q = normaliser(requete.value.trim());
  return musee.oeuvres.filter((o) => {
    if (salle.value && o.salle !== salle.value) return false;
    if (periode.value && !PERIODES[periode.value](o)) return false;
    if (!q) return true;
    const botte = normaliser(`${o.titre} ${o.texte} ${o.origine2026 || ''} ${o.annee || ''}`);
    return q.split(/\s+/).every((mot) => botte.includes(mot));
  });
});

function effacer() {
  requete.value = '';
  salle.value = '';
  periode.value = '';
}
</script>

<template>
  <div class="conteneur">
    <h1>Rechercher une œuvre</h1>

    <form class="filtres panneau" role="search" @submit.prevent>
      <div class="champ gros">
        <label for="q">Mot-clé</label>
        <input id="q" v-model="requete" type="search" autocomplete="off" placeholder="Ex. : vaccin, Mars, fusion…" />
      </div>
      <div class="champ">
        <label for="salle">Salle</label>
        <select id="salle" v-model="salle">
          <option value="">Toutes les salles</option>
          <option v-for="s in musee.salles" :key="s.id" :value="s.id">{{ s.nom }}</option>
        </select>
      </div>
      <div class="champ">
        <label for="periode">Période</label>
        <select id="periode" v-model="periode">
          <option value="">Toutes les périodes</option>
          <optgroup label="Par nature">
            <option value="reel">Réel (2006–2026)</option>
            <option value="futur">Futur plausible (2026–2046)</option>
            <option value="jamais">Jamais réalisé</option>
          </optgroup>
          <optgroup label="Par décennie">
            <option value="2006-2015">2006–2015</option>
            <option value="2016-2026">2016–2026</option>
            <option value="2027-2036">2027–2036</option>
            <option value="2037-2046">2037–2046</option>
          </optgroup>
        </select>
      </div>
      <button type="button" class="bouton" @click="effacer">Effacer les filtres</button>
    </form>

    <p class="compte" role="status" aria-live="polite">
      {{ resultats.length }} œuvre{{ resultats.length > 1 ? 's' : '' }} trouvée{{ resultats.length > 1 ? 's' : '' }}
    </p>

    <ul v-if="resultats.length" class="grille-cartes">
      <li v-for="o in resultats" :key="o.id"><CarteOeuvre :oeuvre="o" /></li>
    </ul>
    <p v-else-if="musee.etat === 'pret'">
      Aucun souvenir ne correspond. Essayez un autre mot ou
      <button type="button" class="lien-bouton" @click="effacer">effacez les filtres</button>.
    </p>
  </div>
</template>

<style scoped>
.filtres {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  align-items: end;
  margin: 1.5rem 0 1rem;
}
.gros { grid-column: 1 / -1; }
@media (min-width: 52rem) { .gros { grid-column: auto; } }
.champ { display: flex; flex-direction: column; gap: 0.3rem; }
label { font-weight: 700; }
input, select {
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 1.5px solid var(--bordure);
  border-radius: 10px;
  background: var(--fond);
  color: var(--texte);
  font: inherit;
}
.compte { font-weight: 700; margin-block: 1rem; }
ul { list-style: none; }
.lien-bouton {
  background: none; border: 0; padding: 0; font: inherit;
  color: var(--accent); text-decoration: underline; cursor: pointer;
}
</style>
