import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router-dom';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/archivo/index.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/planche.css';
import './styles/composants.css';
import './styles/panneaux.css';
import './styles/visite.css';
import './styles/vitrine.css';
import './styles/pages.css';
import './styles/epoques.css';
import './styles/fonds.css';
import './styles/voyage.css';
import './styles/ambiance.css';
import './styles/accueil.css';
import './styles/visite-guidee.css';
import './stores/reglages.js'; // applique les réglages avant le premier affichage
import './stores/epoque.js'; // puis l'époque mémorisée
import { routes } from './routes.jsx';

// Habillage sombre posé avant le premier affichage (pas de flash blanc).
{
  const chemin = window.location.pathname;
  const racine = document.documentElement.classList;
  racine.toggle('page-accueil', chemin === '/');
  racine.toggle('page-recherche', chemin === '/recherche');
  racine.toggle(
    'page-sombre',
    chemin === '/' || chemin === '/recherche' || chemin === '/quiz' || chemin === '/frise' || /^\/cyber\/?$/.test(chemin) || /^\/salles(\/|$)/.test(chemin),
  );
}

const routeur = createBrowserRouter(routes);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={routeur} />
  </StrictMode>,
);
