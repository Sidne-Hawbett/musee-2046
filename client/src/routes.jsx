import App from './App.jsx';
import Provisoire from './pages/Provisoire.jsx';

export const routes = [
  {
    path: '/',
    Component: App,
    children: [
      { index: true, Component: Provisoire },
      { path: '*', Component: Provisoire },
    ],
  },
];
