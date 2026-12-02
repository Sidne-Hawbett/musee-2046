<script setup>
import { computed } from 'vue';
import { useMuseeStore, LIBELLES_TYPE, anneeTexte } from '../stores/musee.js';
import { useReglagesStore } from '../stores/reglages.js';
import IllustrationOeuvre from './IllustrationOeuvre.vue';
import LectureAudio from './LectureAudio.vue';

// Composant unique de fiche, utilisé pour toutes les œuvres (vue Œuvre et visite guidée).
const props = defineProps({
  oeuvre: { type: Object, required: true },
  niveauTitre: { type: Number, default: 1 },
  commentaire: { type: String, default: '' },
  // Première ouverture : l'illustration se « restaure » (flou → net), si l'effet est actif.
  restauration: { type: Boolean, default: false },
});

const musee = useMuseeStore();
const reglages = useReglagesStore();

const salle = computed(() => musee.salle(props.oeuvre.salle));
const texteAffiche = computed(() =>
  reglages.r.facileALire && props.oeuvre.facile ? props.oeuvre.facile : props.oeuvre.texte,
);
// Segments lus à voix haute : le souvenir du Voyageur d'abord (si activé), puis la fiche.
const segmentsAudio = computed(() => {
  const o = props.oeuvre;
  const segments = [];
  if (reglages.r.narrateur && o.narration) segments.push(o.narration);
  segments.push(o.annee ? `${o.titre}. En ${o.annee}.` : `${o.titre}.`);
  segments.push(texteAffiche.value);
  if (o.origine2026) segments.push(`Origine en 2026. ${o.origine2026}`);
  return segments;
});
const titreTag = computed(() => `h${props.niveauTitre}`);
</script>

<template>
  <article class="fiche">
    <div class="visuel" :class="{ restauration: restauration && reglages.effacementActif }">
      <IllustrationOeuvre :oeuvre="oeuvre" :couleur="salle?.couleur" grande />
    </div>

    <div class="contenu">
      <p class="meta">
        <span :class="['badge', `badge-${oeuvre.type}`]">{{ LIBELLES_TYPE[oeuvre.type] }}</span>
        <span class="annee">{{ anneeTexte(oeuvre) }}</span>
        <RouterLink v-if="salle" :to="`/salles/${salle.id}`" class="salle-lien">
          <span aria-hidden="true">{{ salle.emoji }}</span> {{ salle.nom }}
        </RouterLink>
      </p>

      <component :is="titreTag" class="titre">{{ oeuvre.titre }}</component>

      <p v-if="commentaire" class="guide-commentaire">
        <span class="guide-etiquette">Le guide dit :</span> {{ commentaire }}
      </p>

      <p class="texte" :lang="'fr'">{{ texteAffiche }}</p>

      <section v-if="oeuvre.origine2026" class="origine" aria-labelledby="origine-titre">
        <h2 id="origine-titre">
          <span aria-hidden="true">🔬</span>
          {{ oeuvre.type === 'futur' ? 'Origine en 2026' : 'Ce que dit la réalité de 2026' }}
        </h2>
        <p>{{ oeuvre.origine2026 }}</p>
      </section>

      <blockquote v-if="oeuvre.narration" class="souvenir">
        <p class="souvenir-etiquette">Le souvenir du Voyageur</p>
        <p>« {{ oeuvre.narration }} »</p>
      </blockquote>

      <LectureAudio :segments="segmentsAudio" :libelle="reglages.r.narrateur ? 'Écouter le Voyageur' : 'Écouter cette fiche'" />

      <section class="sources" aria-labelledby="sources-titre">
        <h2 id="sources-titre">Sources</h2>
        <ul>
          <li v-for="s in oeuvre.sources" :key="s.url">
            <a :href="s.url" target="_blank" rel="noopener noreferrer">
              {{ s.titre }}<span class="visuellement-cache"> (nouvel onglet)</span>
            </a>
          </li>
        </ul>
        <p v-if="oeuvre.type === 'futur'" class="avertissement">
          L'année et le contenu de cette œuvre sont imaginés : une anticipation plausible,
          pas une prévision.
        </p>
      </section>
    </div>
  </article>
</template>

<style scoped>
.fiche { display: grid; gap: 1.5rem; }
@media (min-width: 52rem) {
  .fiche { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); align-items: start; }
  .visuel { position: sticky; top: 5.5rem; }
}
/* Restauration du souvenir : l'image passe du flou au net, balayée par une ligne lumineuse.
   Seule l'illustration bouge, jamais le texte. */
.visuel { position: relative; }
.restauration > :first-child { animation: nettete 1.6s ease-out both; }
.restauration::after {
  content: '';
  position: absolute;
  left: 0; right: 0; top: 0;
  height: 14%;
  border-radius: 8px;
  background: linear-gradient(180deg, transparent, rgb(94 224 208 / 0.55), transparent);
  pointer-events: none;
  animation: balayage 1.6s ease-in-out both;
}
@keyframes nettete {
  from { filter: blur(14px) saturate(0.4); transform: scale(1.04); }
  to { filter: none; transform: none; }
}
@keyframes balayage {
  from { top: -14%; opacity: 1; }
  to { top: 100%; opacity: 0; }
}
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.9rem; margin: 0 0 0.75rem; }
.annee { font-size: 1.1rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.salle-lien { margin-left: auto; font-weight: 600; }
.titre { margin-bottom: 0.75rem; }
.texte { font-size: 1.12rem; }
.guide-commentaire {
  background: var(--fond-3);
  border-left: 4px solid var(--futur);
  padding: 0.8rem 1rem;
  border-radius: 0 10px 10px 0;
}
.guide-etiquette { font-weight: 800; }
.origine {
  background: var(--fond-2);
  border: 1px solid var(--bordure);
  border-left: 5px solid var(--futur);
  border-radius: 10px;
  padding: 0.9rem 1.1rem 0.2rem;
  margin: 1.25rem 0;
}
.souvenir {
  margin: 1.25rem 0;
  padding: 0.8rem 1.1rem;
  border-left: 5px solid var(--accent);
  background: var(--fond-3);
  border-radius: 0 10px 10px 0;
  font-style: italic;
}
.souvenir p { margin: 0; }
.souvenir-etiquette {
  font-style: normal;
  font-weight: 800;
  font-size: 0.85rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 0.3rem !important;
}
h2 { font-size: 1.1rem; margin-bottom: 0.4rem; }
.sources { margin-top: 1.5rem; }
.sources ul { padding-left: 1.2rem; margin: 0 0 0.75rem; }
.sources li { margin-bottom: 0.3rem; }
.avertissement { font-size: 0.92rem; color: var(--texte-doux); font-style: italic; }
</style>
