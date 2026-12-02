<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import JaugeMemoire from './JaugeMemoire.vue';

defineEmits(['ouvrir-accessibilite']);

const route = useRoute();
const menuOuvert = ref(false);
watch(() => route.fullPath, () => (menuOuvert.value = false));

const liens = [
  { to: '/frise', texte: 'Frise' },
  { to: '/salles', texte: 'Salles' },
  { to: '/visite-guidee', texte: 'Visite guidée' },
  { to: '/recherche', texte: 'Rechercher' },
  { to: '/coup-de-coeur', texte: 'Coup de cœur' },
  { to: '/a-propos', texte: 'À propos' },
];
</script>

<template>
  <header class="site-entete">
    <div class="conteneur barre">
      <RouterLink to="/" class="logo">
        <svg aria-hidden="true" viewBox="0 0 64 64" width="36" height="36">
          <rect width="64" height="64" rx="14" fill="#0d1321" />
          <path d="M12 50V26L32 14l20 12v24" fill="none" stroke="#5ee0d0" stroke-width="4" stroke-linejoin="round" />
          <path d="M20 50V32m8 18V32m8 18V32m8 18V32" stroke="#ffc861" stroke-width="4" stroke-linecap="round" />
        </svg>
        <span>Musée <strong>2046</strong></span>
      </RouterLink>

      <div class="outils">
        <JaugeMemoire compacte />
        <button type="button" class="bouton bouton-petit" @click="$emit('ouvrir-accessibilite')">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <circle cx="12" cy="4" r="2.2" />
            <path d="M4 7.5h16v2.2l-5.2.8v3.8l2.4 7.2-2.1.7L12 15.6l-3.1 6.6-2.1-.7 2.4-7.2v-3.8L4 9.7z" />
          </svg>
          <span>Accessibilité</span>
        </button>
        <button
          type="button"
          class="bouton bouton-petit bouton-menu"
          :aria-expanded="menuOuvert"
          aria-controls="navigation-principale"
          @click="menuOuvert = !menuOuvert"
        >
          <span aria-hidden="true">☰</span> Menu
        </button>
      </div>

      <nav id="navigation-principale" aria-label="Navigation principale" :class="{ ouvert: menuOuvert }">
        <ul>
          <li v-for="l in liens" :key="l.to">
            <RouterLink :to="l.to">{{ l.texte }}</RouterLink>
          </li>
        </ul>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-entete {
  position: sticky;
  top: 0;
  z-index: 20;
  background: color-mix(in srgb, var(--fond) 92%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--bordure);
}
.barre {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  padding-block: 0.6rem;
}
.logo {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--texte);
  text-decoration: none;
  font-size: 1.2rem;
  margin-right: auto;
}
.logo strong { color: var(--accent); }
.outils { display: flex; align-items: center; gap: 0.5rem; order: 2; }
nav { order: 3; width: 100%; display: none; }
nav.ouvert { display: block; }
nav ul {
  list-style: none;
  margin: 0;
  padding: 0.5rem 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
nav a {
  display: block;
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  color: var(--texte);
  text-decoration: none;
  font-weight: 600;
}
nav a:hover { background: var(--fond-3); }
nav a.router-link-active { color: var(--accent); text-decoration: underline; text-underline-offset: 0.3em; }

@media (max-width: 30rem) {
  .outils .bouton span:not([aria-hidden]) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}

@media (min-width: 64rem) {
  .bouton-menu { display: none; }
  nav { display: block; width: auto; order: 1; }
  nav ul { flex-direction: row; padding: 0; }
  nav a { padding: 0.5rem 0.65rem; }
}
</style>
