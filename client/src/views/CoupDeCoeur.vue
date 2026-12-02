<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const musee = useMuseeStore();

const votes = ref([]);
const choix = ref('');
const message = ref('');
const erreur = ref(false);
const envoi = ref(false);
const aVote = ref(lireStockage('musee2046.vote', null));
let minuteur;

const total = computed(() => votes.value.reduce((s, v) => s + v.total, 0));
const classement = computed(() =>
  votes.value
    .map((v) => ({ ...v, oeuvre: musee.oeuvre(v.oeuvreId) }))
    .filter((v) => v.oeuvre)
    .slice(0, 10),
);

async function charger() {
  try {
    const r = await fetch('/api/votes');
    if (r.ok) votes.value = await r.json();
  } catch {
    /* on garde le dernier classement connu */
  }
}

async function voter() {
  if (!choix.value || envoi.value) return;
  envoi.value = true;
  message.value = '';
  erreur.value = false;
  try {
    const r = await fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oeuvreId: choix.value }),
    });
    const donnees = await r.json();
    if (r.ok) {
      votes.value = donnees;
      aVote.value = choix.value;
      ecrireStockage('musee2046.vote', choix.value);
      message.value = 'Merci, votre vote est enregistré !';
    } else {
      erreur.value = true;
      message.value = donnees.erreur || 'Le vote a échoué.';
    }
  } catch {
    erreur.value = true;
    message.value = 'Impossible de joindre le serveur.';
  } finally {
    envoi.value = false;
  }
}

onMounted(() => {
  charger();
  // Classement « en direct » : actualisation toutes les 10 secondes tant que la page est visible
  minuteur = setInterval(() => !document.hidden && charger(), 10000);
});
onBeforeUnmount(() => clearInterval(minuteur));
</script>

<template>
  <div class="conteneur etroit">
    <h1>Coup de cœur du public</h1>
    <p class="chapeau">
      Quelle est votre œuvre préférée ? Un vote par minute et par visiteur, sans compte et sans
      aucune donnée personnelle.
    </p>

    <form class="panneau" @submit.prevent="voter">
      <label for="oeuvre-vote">Mon œuvre préférée</label>
      <select id="oeuvre-vote" v-model="choix" required>
        <option value="" disabled>Choisir une œuvre…</option>
        <optgroup v-for="s in musee.salles" :key="s.id" :label="s.nom">
          <option v-for="o in musee.oeuvresDeSalle(s.id)" :key="o.id" :value="o.id">{{ o.titre }}</option>
        </optgroup>
      </select>
      <button type="submit" class="bouton bouton-principal" :disabled="!choix || envoi">Voter</button>
      <p v-if="aVote && !message" class="aide">
        Votre dernier vote : {{ musee.oeuvre(aVote)?.titre }}.
      </p>
      <p v-if="message" :class="['retour', { erreur }]" role="status">{{ message }}</p>
    </form>

    <section aria-labelledby="classement">
      <h2 id="classement">Classement en direct <span class="total">({{ total }} vote{{ total > 1 ? 's' : '' }})</span></h2>
      <ol v-if="classement.length" class="classement">
        <li v-for="v in classement" :key="v.oeuvreId">
          <span class="nom">
            <RouterLink :to="`/oeuvres/${v.oeuvreId}`">{{ v.oeuvre.titre }}</RouterLink>
          </span>
          <span class="barre" aria-hidden="true">
            <span :style="{ width: (v.total / classement[0].total) * 100 + '%' }"></span>
          </span>
          <span class="points">{{ v.total }}</span>
        </li>
      </ol>
      <p v-else>Aucun vote pour l'instant : soyez le premier !</p>
      <p class="aide">
        Sur l'hébergement gratuit, les votes repartent de zéro à chaque mise à jour du site.
      </p>
    </section>
  </div>
</template>

<style scoped>
.etroit { max-width: 46rem; }
form { display: flex; flex-direction: column; align-items: flex-start; gap: 0.6rem; margin-block: 1.5rem 2.5rem; }
label { font-weight: 700; }
select {
  width: 100%;
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 1.5px solid var(--bordure);
  border-radius: 10px;
  background: var(--fond);
  color: var(--texte);
  font: inherit;
}
.aide { color: var(--texte-doux); font-size: 0.9rem; margin: 0; }
.retour { font-weight: 700; margin: 0; }
.retour.erreur { color: #b3261e; }
:root[data-theme='sombre'] .retour.erreur, :root[data-theme='contraste'] .retour.erreur { color: #ff9b94; }
.total { font-weight: 500; color: var(--texte-doux); font-size: 0.9em; }
.classement { list-style: none; padding: 0; margin: 1rem 0; display: grid; gap: 0.5rem; }
.classement li {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) 2.5rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: var(--fond-2);
  border: 1px solid var(--bordure);
  border-radius: 10px;
}
.barre { height: 0.7rem; background: var(--fond-3); border-radius: 999px; overflow: hidden; }
.barre span { display: block; height: 100%; background: var(--accent); transition: width 0.4s; }
.points { text-align: right; font-weight: 800; font-variant-numeric: tabular-nums; }
</style>
