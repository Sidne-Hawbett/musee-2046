<script setup>
import { computed } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import { useMemoireStore } from '../stores/memoire.js';
import { useInteretsStore } from '../stores/interets.js';

const musee = useMuseeStore();
const memoire = useMemoireStore();
const interets = useInteretsStore();

// Les salles choisies comme centres d'intérêt passent en tête.
const thematiques = computed(() => interets.prioritaires(musee.salles.filter((s) => !s.speciale)));
const speciales = computed(() => interets.prioritaires(musee.salles.filter((s) => s.speciale)));

function visitees(salleId) {
  return musee.oeuvresDeSalle(salleId).filter((o) => memoire.estVisitee(o.id)).length;
}
</script>

<template>
  <div class="conteneur">
    <h1>Plan du musée</h1>
    <p class="chapeau">
      Cinq salles thématiques et deux salles spéciales s'ouvrent depuis le couloir central.
    </p>
    <p v-if="interets.actif" class="astuce">
      ★ Vos centres d'intérêt passent en tête : {{ interets.noms.join(', ') }}.
      <RouterLink to="/">Modifier</RouterLink>
    </p>
    <p><RouterLink to="/frise">← Retourner à la frise 2006–2046</RouterLink></p>

    <p v-if="musee.etat !== 'pret'" class="etat-chargement" role="status">Chargement du plan…</p>

    <template v-else>
      <section aria-labelledby="t-thematiques">
        <h2 id="t-thematiques">Salles thématiques</h2>
        <ul class="grille-cartes">
          <li v-for="s in thematiques" :key="s.id" v-incline v-apparait class="salle" :style="{ '--teinte': s.couleur }">
            <span v-if="interets.estChoisie(s.id)" class="pour-vous">★ Pour vous</span>
            <span class="emoji" aria-hidden="true">{{ s.emoji }}</span>
            <h3><RouterLink :to="`/salles/${s.id}`" class="etendu">{{ s.nom }}</RouterLink></h3>
            <p>{{ s.sousTitre }}</p>
            <p class="compte">{{ visitees(s.id) }} / {{ s.nombreOeuvres }} œuvres restaurées</p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="t-speciales" class="suite">
        <h2 id="t-speciales">Salles spéciales</h2>
        <ul class="grille-cartes">
          <li v-for="s in speciales" :key="s.id" v-incline v-apparait class="salle" :style="{ '--teinte': s.couleur }">
            <span v-if="interets.estChoisie(s.id)" class="pour-vous">★ Pour vous</span>
            <span class="emoji" aria-hidden="true">{{ s.emoji }}</span>
            <h3><RouterLink :to="`/salles/${s.id}`" class="etendu">{{ s.nom }}</RouterLink></h3>
            <p>{{ s.sousTitre }}</p>
            <p class="compte">{{ visitees(s.id) }} / {{ s.nombreOeuvres }} œuvres restaurées</p>
          </li>
          <li class="salle pointillee">
            <span class="emoji" aria-hidden="true">❤️</span>
            <h3><RouterLink to="/coup-de-coeur" class="etendu">Coup de cœur du public</RouterLink></h3>
            <p>Votez pour votre œuvre préférée et suivez le classement en direct.</p>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.suite { margin-top: 2.5rem; }
.astuce { font-weight: 600; }
.pour-vous {
  position: absolute;
  top: 0.7rem;
  right: 0.8rem;
  font-size: 0.8rem;
  font-weight: 800;
  padding: 0.15em 0.6em;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-texte);
}
ul { list-style: none; }
.salle {
  position: relative;
  background: var(--fond-2);
  border: 1px solid var(--bordure);
  border-top: 6px solid var(--teinte, var(--accent));
  border-radius: var(--rayon);
  padding: 1.1rem 1.2rem 1.2rem;
  box-shadow: var(--ombre);
  transition: transform 0.2s ease;
}
.salle:hover, .salle:focus-within { transform: translateY(-3px); }
.salle:has(.etendu:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
.pointillee { border-style: dashed; border-top-style: dashed; }
.emoji { font-size: 2rem; line-height: 1; display: block; margin-bottom: 0.4rem; }
.salle h3 { margin-bottom: 0.3rem; }
.etendu { color: var(--texte); text-decoration: none; }
.etendu::after { content: ''; position: absolute; inset: 0; border-radius: var(--rayon); }
.etendu:focus-visible { outline: none; }
.salle p { margin: 0 0 0.3rem; color: var(--texte-doux); }
.compte { font-weight: 700; font-size: 0.92rem; color: var(--texte) !important; }
</style>
