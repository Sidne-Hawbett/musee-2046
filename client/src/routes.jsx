import App from './App.jsx';
import Accueil from './pages/Accueil.jsx';
import Visite from './pages/Visite.jsx';
import VisiteGuidee from './pages/VisiteGuidee.jsx';
import Introuvable from './pages/Introuvable.jsx';

// Les autres pages ne sont téléchargées qu'à leur première ouverture (éco-conception).
const differee = (charger) => () => charger().then((m) => ({ Component: m.default }));

export const routes = [
  {
    path: '/',
    Component: App,
    HydrateFallback: () => null, // l'écran de démarrage d'index.html couvre cette attente
    children: [
      { index: true, Component: Accueil },
      { path: 'visite/:salle?/:oeuvre?', Component: Visite },
      { path: 'visite-guidee/:etape?', Component: VisiteGuidee },
      { path: 'frise', lazy: differee(() => import('./pages/Frise.jsx')) },
      { path: 'salles', lazy: differee(() => import('./pages/Salles.jsx')) },
      { path: 'salles/:id', lazy: differee(() => import('./pages/Salle.jsx')) },
      { path: 'oeuvres/:id', lazy: differee(() => import('./pages/Oeuvre.jsx')) },
      { path: 'recherche', lazy: differee(() => import('./pages/Recherche.jsx')) },
      { path: 'quiz', lazy: differee(() => import('./pages/Quiz.jsx')) },
      { path: 'cyber', lazy: differee(() => import('./pages/CyberEscape.jsx')) },
      { path: 'coup-de-coeur', lazy: differee(() => import('./pages/CoupDeCoeur.jsx')) },
      { path: 'defis', lazy: differee(() => import('./pages/Defis.jsx')) },
      { path: 'a-propos', lazy: differee(() => import('./pages/APropos.jsx')) },
      { path: 'accessibilite', lazy: differee(() => import('./pages/Accessibilite.jsx')) },
      { path: 'vingt-ans', lazy: differee(() => import('./pages/VingtAns.jsx')) },
      { path: 'admin/*', lazy: differee(() => import('./pages/Admin.jsx')) },
      { path: '*', Component: Introuvable },
    ],
  },
];
