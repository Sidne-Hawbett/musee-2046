<script setup>
import { ref } from 'vue';

// Easter egg : clin d'œil aux 20 éditions de la Nuit de l'Info (2006 → 2026).
const annees = Array.from({ length: 20 }, (_, i) => 2007 + i);
const lumieres = ref(new Set());
function allumer(a) {
  const s = new Set(lumieres.value);
  s.add(a);
  lumieres.value = s;
}
</script>

<template>
  <div class="conteneur">
    <p class="surtitre">Salle secrète</p>
    <h1>20 ans de Nuit de l'Info</h1>
    <p class="chapeau">
      Une nuit par an, des étudiants codent jusqu'au matin. Vingt éditions, ça fait vingt nuits
      blanches… et vingt histoires. Allumez les bougies !
    </p>

    <ul class="gateau" aria-label="Les 20 éditions">
      <li v-for="a in annees" :key="a">
        <button
          type="button"
          class="bougie"
          :class="{ allumee: lumieres.has(a) }"
          :aria-pressed="lumieres.has(a)"
          :aria-label="`Édition ${a - 2006} (${a})`"
          @click="allumer(a)"
        >
          <span aria-hidden="true">{{ lumieres.has(a) ? '🔥' : '🕯️' }}</span>
          <span class="num" aria-hidden="true">{{ a - 2006 }}</span>
        </button>
      </li>
    </ul>

    <p v-if="lumieres.size === 20" class="bravo" role="status">
      🎉 Joyeux anniversaire, Nuit de l'Info ! Rendez-vous en 2046 pour la 40<sup>e</sup>.
    </p>
    <p v-else class="aide" role="status">{{ lumieres.size }} bougie(s) allumée(s) sur 20.</p>

    <p><RouterLink to="/">Retour à l'accueil</RouterLink></p>
  </div>
</template>

<style scoped>
.gateau { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr)); gap: 0.6rem; margin-block: 1.5rem; }
.bougie {
  width: 100%;
  min-height: 4.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1.5px solid var(--bordure);
  border-radius: 12px;
  background: var(--fond-2);
  color: var(--texte);
  font: inherit;
  font-size: 1.6rem;
  cursor: pointer;
}
.bougie.allumee { border-color: var(--futur); background: var(--fond-3); }
.num { font-size: 0.85rem; font-weight: 800; }
.bravo { font-size: 1.3rem; font-weight: 800; }
.aide { color: var(--texte-doux); }
</style>
