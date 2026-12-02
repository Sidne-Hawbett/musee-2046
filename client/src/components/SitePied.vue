<template>
  <footer class="site-pied">
    <div class="conteneur">
      <nav aria-label="Liens de pied de page">
        <ul>
          <li><RouterLink to="/a-propos">À propos et sources</RouterLink></li>
          <li><RouterLink to="/accessibilite">Accessibilité : partiellement conforme</RouterLink></li>
          <li><RouterLink to="/quiz">Quiz de sortie</RouterLink></li>
        </ul>
      </nav>
      <p>
        Musée 2046 — Nuit de l'Info 2026, 20<sup>e</sup> édition. Code sous licence MIT.
        Aucun compte, aucun cookie, aucune donnée personnelle collectée.
      </p>
      <p class="indice">Astuce de conservateur : certains souvenirs se cachent derrière ↑ ↑ ↓ ↓ ← → ← → B A.</p>
    </div>
  </footer>
</template>

<style scoped>
.site-pied {
  border-top: 1px solid var(--bordure);
  background: var(--fond-3);
  padding-block: 2rem;
  font-size: 0.95rem;
  color: var(--texte-doux);
}
ul { list-style: none; display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; padding: 0; margin: 0 0 1rem; }
.indice { font-size: 0.85rem; }
</style>
