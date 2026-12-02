<script setup>
import { computed, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useMuseeStore } from '../stores/musee.js';
import { useMemoireStore } from '../stores/memoire.js';
import { useInteretsStore } from '../stores/interets.js';
import { definirTitre } from '../router.js';
import FicheOeuvre from '../components/FicheOeuvre.vue';

const props = defineProps({ etape: { type: String, default: undefined } });
const musee = useMuseeStore();
const memoire = useMemoireStore();
const router = useRouter();
const interets = useInteretsStore();

// Visite composée selon les centres d'intérêt (F15), sinon visite standard.
const etapes = computed(() => interets.visite);
const numero = computed(() => {
  const n = parseInt(props.etape, 10);
  return Number.isInteger(n) ? n : 0;
});
const index = computed(() => numero.value - 1);
const courante = computed(() => etapes.value[index.value]);
const enCours = computed(() => numero.value >= 1 && numero.value <= etapes.value.length);
const terminee = computed(() => etapes.value.length > 0 && numero.value === etapes.value.length + 1);

watchEffect(() => {
  if (courante.value) {
    memoire.visiter(courante.value.id);
    definirTitre(`Visite guidée, étape ${numero.value} : ${courante.value.titre}`);
  } else if (terminee.value) definirTitre('Fin de la visite guidée');
  else definirTitre('Visite guidée');
});

function aller(n) {
  router.push(`/visite-guidee/${n}`);
}
</script>

<template>
  <div class="conteneur">
    <p v-if="musee.etat !== 'pret'" class="etat-chargement" role="status">Le guide arrive…</p>

    <!-- Introduction -->
    <section v-else-if="!props.etape" class="panneau intro" aria-labelledby="titre-intro">
      <div class="guide" aria-hidden="true">🧭</div>
      <p class="surtitre">Visite guidée</p>
      <h1 id="titre-intro">Je suis Archi, votre guide virtuel</h1>
      <p class="chapeau">
        Je vous emmène à travers {{ etapes.length }} œuvres choisies, de 2006 à 2046, avec un
        petit commentaire pour chacune. Utilisez les boutons « Suivant » et « Précédent »,
        ou les flèches du clavier.
      </p>
      <p v-if="interets.actif" class="perso">
        ★ Visite composée pour vous : {{ interets.noms.join(', ') }}.
        <RouterLink to="/">Modifier mes centres d'intérêt</RouterLink>
      </p>
      <p>Durée : environ 10 minutes. Chaque œuvre visitée restaure un souvenir.</p>
      <button type="button" class="bouton bouton-principal" @click="aller(1)">Commencer la visite</button>
    </section>

    <!-- Étapes -->
    <template v-else-if="enCours && courante">
      <div class="progression">
        <p class="etape">Étape {{ numero }} sur {{ etapes.length }}</p>
        <progress :max="etapes.length" :value="numero" aria-label="Avancement de la visite"></progress>
      </div>

      <FicheOeuvre :oeuvre="courante" :commentaire="courante.guide" :niveau-titre="1" />

      <nav class="navigation" aria-label="Étapes de la visite">
        <button
          type="button"
          class="bouton"
          :disabled="numero === 1"
          @click="aller(numero - 1)"
        >
          <span aria-hidden="true">←</span> Précédent
        </button>
        <button type="button" class="bouton bouton-principal" @click="aller(numero + 1)">
          {{ numero === etapes.length ? 'Terminer la visite' : 'Suivant' }}
          <span aria-hidden="true">→</span>
        </button>
      </nav>
    </template>

    <!-- Fin -->
    <section v-else-if="terminee" class="panneau intro" aria-labelledby="titre-fin">
      <div class="guide" aria-hidden="true">🎉</div>
      <h1 id="titre-fin">Visite terminée !</h1>
      <p class="chapeau">
        Vous avez restauré {{ memoire.nombre }} souvenirs sur {{ memoire.total }}
        ({{ memoire.pourcentage }} %).
      </p>
      <p>Que voulez-vous faire maintenant ?</p>
      <div class="actions">
        <RouterLink to="/quiz" class="bouton bouton-principal">Faire le quiz de sortie</RouterLink>
        <RouterLink to="/frise" class="bouton">Explorer la frise librement</RouterLink>
        <RouterLink to="/coup-de-coeur" class="bouton">Voter pour mon œuvre préférée</RouterLink>
      </div>
    </section>

    <template v-else>
      <h1>Étape introuvable</h1>
      <p><RouterLink to="/visite-guidee">Revenir au début de la visite</RouterLink></p>
    </template>
  </div>
</template>

<style scoped>
.intro { max-width: 44rem; margin-inline: auto; text-align: center; }
.intro p { margin-inline: auto; }
.perso { font-weight: 700; }
.guide { font-size: 3.5rem; line-height: 1; margin-bottom: 0.5rem; }
.progression { margin-bottom: 1.5rem; }
.etape { font-weight: 800; margin: 0 0 0.4rem; }
progress {
  width: 100%;
  height: 0.8rem;
  accent-color: var(--accent);
}
.navigation {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--bordure);
  position: sticky;
  bottom: 0;
  background: var(--fond);
  padding-bottom: 1rem;
}
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.75rem; margin-top: 1rem; }
</style>
