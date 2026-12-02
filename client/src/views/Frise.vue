<script setup>
import { computed } from 'vue';
import { useMuseeStore } from '../stores/musee.js';
import { useInteretsStore } from '../stores/interets.js';
import CarteOeuvre from '../components/CarteOeuvre.vue';

const musee = useMuseeStore();
const interets = useInteretsStore();

const reel = computed(() => musee.oeuvres.filter((o) => o.type === 'reel'));
const futur = computed(() => musee.oeuvres.filter((o) => o.type === 'futur'));
const jamais = computed(() => musee.oeuvres.filter((o) => o.type === 'jamais'));
</script>

<template>
  <div class="conteneur">
    <h1>Frise 2006–2046</h1>
    <p class="chapeau">
      Le couloir central du musée. À gauche de 2026, la réalité vérifiée et sourcée. Après
      2026, un futur plausible : chaque invention part d'une technologie qui existe déjà.
    </p>

    <p v-if="interets.actif" class="mise-en-avant">
      ★ Mises en avant pour vous : {{ interets.noms.join(', ') }}.
      <RouterLink to="/">Modifier mes centres d'intérêt</RouterLink>
    </p>

    <p v-if="musee.etat !== 'pret'" class="etat-chargement" role="status">Chargement de la frise…</p>

    <template v-else>
      <section aria-labelledby="titre-reel" class="periode">
        <h2 id="titre-reel"><span class="repere reel">2006 → 2026</span> Le réel</h2>
        <ol class="grille-cartes">
          <li v-for="o in reel" :key="o.id" v-apparait><CarteOeuvre :oeuvre="o" /></li>
        </ol>
      </section>

      <div class="ligne-2026" role="separator" aria-label="Frontière entre le réel et le futur">
        <span>2026 · aujourd'hui</span>
      </div>

      <section aria-labelledby="titre-futur" class="periode">
        <h2 id="titre-futur"><span class="repere futur">2026 → 2046</span> Le futur plausible</h2>
        <ol class="grille-cartes">
          <li v-for="o in futur" :key="o.id" v-apparait><CarteOeuvre :oeuvre="o" /></li>
        </ol>
      </section>

      <section aria-labelledby="titre-jamais" class="periode">
        <h2 id="titre-jamais"><span class="repere jamais">Hors du temps</span> Ce qui n'arrivera sans doute jamais</h2>
        <ol class="grille-cartes">
          <li v-for="o in jamais" :key="o.id" v-apparait><CarteOeuvre :oeuvre="o" /></li>
        </ol>
      </section>
    </template>
  </div>
</template>

<style scoped>
.mise-en-avant { font-weight: 600; }
.periode { margin-top: 2rem; }
.periode h2 { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
.repere {
  font-size: 0.95rem;
  padding: 0.2em 0.75em;
  border-radius: 999px;
  border: 2px solid currentColor;
  font-variant-numeric: tabular-nums;
}
.repere.reel { color: var(--reel); }
.repere.futur { color: var(--futur); }
.repere.jamais { color: var(--jamais); }
ol { list-style: none; }
.ligne-2026 {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 2.5rem 0 0;
  color: var(--texte-doux);
  font-weight: 800;
}
.ligne-2026::before, .ligne-2026::after {
  content: '';
  flex: 1;
  border-top: 3px dashed var(--bordure);
}
</style>
