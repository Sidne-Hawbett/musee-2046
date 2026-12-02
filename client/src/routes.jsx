import App from './App.jsx';
import Provisoire from './pages/Provisoire.jsx';
import Visite from './pages/Visite.jsx';
import VisiteGuidee from './pages/VisiteGuidee.jsx';

export const routes = [
  {
    path: '/',
    Component: App,
    children: [
      { index: true, Component: Provisoire },
      { path: 'visite/:salle?/:oeuvre?', Component: Visite },
      { path: 'visite-guidee/:etape?', Component: VisiteGuidee },
      { path: '*', Component: Provisoire },
    ],
  },
];
