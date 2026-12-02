import { createRouter, createWebHistory } from 'vue-router';
import Accueil from './views/Accueil.vue';

const routes = [
  { path: '/', name: 'accueil', component: Accueil, meta: { titre: 'Accueil' } },
  { path: '/frise', name: 'frise', component: () => import('./views/Frise.vue'), meta: { titre: 'Frise 2006–2046' } },
  { path: '/salles', name: 'plan', component: () => import('./views/Plan.vue'), meta: { titre: 'Plan du musée' } },
  { path: '/salles/:id', name: 'salle', component: () => import('./views/Salle.vue'), props: true, meta: { titre: 'Salle' } },
  { path: '/oeuvres/:id', name: 'oeuvre', component: () => import('./views/Oeuvre.vue'), props: true, meta: { titre: 'Œuvre' } },
  { path: '/visite-guidee/:etape?', name: 'visite', component: () => import('./views/VisiteGuidee.vue'), props: true, meta: { titre: 'Visite guidée' } },
  { path: '/recherche', name: 'recherche', component: () => import('./views/Recherche.vue'), meta: { titre: 'Rechercher une œuvre' } },
  { path: '/quiz', name: 'quiz', component: () => import('./views/Quiz.vue'), meta: { titre: 'Quiz de sortie' } },
  { path: '/coup-de-coeur', name: 'vote', component: () => import('./views/CoupDeCoeur.vue'), meta: { titre: 'Coup de cœur du public' } },
  { path: '/a-propos', name: 'apropos', component: () => import('./views/APropos.vue'), meta: { titre: 'À propos' } },
  { path: '/accessibilite', name: 'accessibilite', component: () => import('./views/Accessibilite.vue'), meta: { titre: "Déclaration d'accessibilité" } },
  { path: '/vingt-ans', name: 'vingt-ans', component: () => import('./views/VingtAns.vue'), meta: { titre: '20 ans de Nuit de l’Info' } },
  { path: '/:chemin(.*)*', name: 'introuvable', component: () => import('./views/Introuvable.vue'), meta: { titre: 'Page introuvable' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash };
    return { top: 0 };
  },
});

// Titre de page générique ; les vues de détail le précisent avec definirTitre().
router.afterEach((to) => {
  document.title = `${to.meta.titre} · Musée 2046`;
});

export function definirTitre(titre) {
  document.title = `${titre} · Musée 2046`;
}

export default router;
