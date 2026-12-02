<script setup>
import { ref, computed } from 'vue';

// Quiz de sortie : 5 questions de culture générale sur la visite, uniquement des choix.
const QUESTIONS = [
  {
    q: "Quelle réaction a produit plus d'énergie qu'elle n'en a reçu au laboratoire NIF en 2022 ?",
    choix: ['La fission', 'La fusion', 'La combustion', 'La photosynthèse'],
    bonne: 1,
    explication: "L'« ignition » de fusion a libéré 3,15 MJ pour 2,05 MJ apportés par les lasers.",
  },
  {
    q: "Qui a reçu le prix Nobel de la paix en 2006 pour le microcrédit ?",
    choix: ['Muhammad Yunus', 'Barack Obama', 'Malala Yousafzai', 'Al Gore'],
    bonne: 0,
    explication: "Muhammad Yunus et la Grameen Bank, au Bangladesh.",
  },
  {
    q: 'Que fait un vaccin à ARN messager ?',
    choix: [
      'Il injecte le virus entier',
      'Il donne à nos cellules la recette d\'une protéine du virus',
      'Il remplace notre ADN',
      'Il tue directement le virus',
    ],
    bonne: 1,
    explication: "Nos cellules fabriquent une protéine inoffensive du virus et entraînent ainsi l'immunité.",
  },
  {
    q: "Quel engin a réalisé en 2021 le premier vol motorisé sur une autre planète ?",
    choix: ['Perseverance', 'Ingenuity', 'Curiosity', 'Voyager'],
    bonne: 1,
    explication: "Ingenuity, un hélicoptère de 1,8 kg, a volé 72 fois sur Mars.",
  },
  {
    q: "Dans le musée, quelle invention de la science-fiction reste impossible pour un humain ?",
    choix: ['Le visiophone', 'Le taxi volant', 'La téléportation', "L'appel vidéo"],
    bonne: 2,
    explication: "On sait téléporter l'état d'une particule, pas un être humain.",
  },
];

const index = ref(0);
const reponse = ref(null);
const valide = ref(false);
const score = ref(0);
const fini = ref(false);

const question = computed(() => QUESTIONS[index.value]);

function valider() {
  if (reponse.value === null) return;
  valide.value = true;
  if (reponse.value === question.value.bonne) score.value++;
}
function suivante() {
  if (index.value === QUESTIONS.length - 1) {
    fini.value = true;
    return;
  }
  index.value++;
  reponse.value = null;
  valide.value = false;
}
function recommencer() {
  index.value = 0;
  reponse.value = null;
  valide.value = false;
  score.value = 0;
  fini.value = false;
}
const message = computed(() => {
  if (score.value === 5) return 'Parfait : vous êtes un(e) conservateur(trice) du futur !';
  if (score.value >= 3) return 'Bravo, vos souvenirs sont bien restaurés.';
  return 'Revisitez quelques salles pour raviver vos souvenirs.';
});
</script>

<template>
  <div class="conteneur etroit">
    <h1>Quiz de sortie</h1>

    <section v-if="!fini" class="panneau" aria-labelledby="question">
      <p class="etape">Question {{ index + 1 }} sur {{ QUESTIONS.length }}</p>
      <form @submit.prevent="valide ? suivante() : valider()">
        <fieldset :disabled="valide">
          <legend id="question">{{ question.q }}</legend>
          <label
            v-for="(c, i) in question.choix"
            :key="i"
            class="option"
            :class="{
              bonne: valide && i === question.bonne,
              mauvaise: valide && i === reponse && i !== question.bonne,
            }"
          >
            <input v-model="reponse" type="radio" name="reponse" :value="i" />
            <span>{{ c }}</span>
          </label>
        </fieldset>

        <div v-if="valide" class="retour" role="status">
          <p>
            <strong>{{ reponse === question.bonne ? '✔ Bonne réponse !' : '✘ Pas tout à fait.' }}</strong>
            {{ question.explication }}
          </p>
        </div>

        <button v-if="!valide" type="submit" class="bouton bouton-principal" :disabled="reponse === null">
          Valider ma réponse
        </button>
        <button v-else type="submit" class="bouton bouton-principal">
          {{ index === QUESTIONS.length - 1 ? 'Voir mon score' : 'Question suivante' }}
        </button>
      </form>
    </section>

    <section v-else class="panneau" aria-labelledby="score">
      <h2 id="score">Votre score : {{ score }} / {{ QUESTIONS.length }}</h2>
      <p class="chapeau">{{ message }}</p>
      <div class="actions">
        <button type="button" class="bouton bouton-principal" @click="recommencer">Rejouer</button>
        <RouterLink to="/coup-de-coeur" class="bouton">Voter pour mon œuvre préférée</RouterLink>
        <RouterLink to="/frise" class="bouton">Retourner à la frise</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.etroit { max-width: 46rem; }
.etape { font-weight: 800; color: var(--texte-doux); margin: 0 0 0.75rem; }
fieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }
legend { font-size: 1.25rem; font-weight: 700; padding: 0; margin-bottom: 1rem; line-height: 1.4; }
.option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  margin-bottom: 0.6rem;
  border: 1.5px solid var(--bordure);
  border-radius: 10px;
  cursor: pointer;
  min-height: 48px;
}
.option:has(input:checked) { border-color: var(--accent); background: var(--fond-3); }
.option input { width: 1.3rem; height: 1.3rem; accent-color: var(--accent); flex: none; }
.option.bonne { border-color: var(--reel); border-width: 3px; }
.option.mauvaise { border-color: #c0392b; border-width: 3px; }
.retour { background: var(--fond-3); padding: 0.75rem 1rem; border-radius: 10px; margin-bottom: 1rem; }
.retour p { margin: 0; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
