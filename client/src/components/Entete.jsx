import { Link, NavLink, useLocation } from 'react-router-dom';
import { useInterface } from '../stores/interface.js';
import JaugeMemoire from './JaugeMemoire.jsx';
import Icone from './Icone.jsx';
import Logo from './Logo.jsx';

const LIENS = [
  { to: '/visite', texte: 'Visiter', exact: true },
  { to: '/visite-guidee', texte: 'Visite guidée' },
  { to: '/frise', texte: 'Collection' },
  { to: '/salles', texte: 'Salles' },
  { to: '/recherche', texte: 'Rechercher' },
  { to: '/quiz', texte: 'Quiz' },
  { to: '/coup-de-coeur', texte: 'Coup de cœur' },
];

const Liens = () => (
  <ul>
    {LIENS.map((l) => (
      <li key={l.to}>
        <NavLink to={l.to} end={l.exact}>{l.texte}</NavLink>
      </li>
    ))}
  </ul>
);

export default function Entete() {
  const { pathname } = useLocation();
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);

  return (
    <header className="entete">
      <div className="conteneur entete-haut">
        <Link to="/" className="entete-accueil"><Logo /></Link>
        <div className="entete-outils">
          <JaugeMemoire compacte />
          <button type="button" className="bouton bouton-petit entete-reglages" onClick={ouvrirReglages}>
            <Icone nom="accessibilite" taille={18} /> <span>Accessibilité</span>
          </button>
          <Link to="/visite" className="bouton bouton-principal bouton-petit entete-entrer">Entrer dans le musée</Link>
          {/* La clé referme le menu à chaque changement de page */}
          <details
            key={pathname}
            className="menu"
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              e.currentTarget.open = false;
              e.currentTarget.querySelector('summary').focus();
            }}
          >
            <summary className="bouton bouton-petit"><Icone nom="menu" taille={18} /> Menu</summary>
            <nav aria-label="Navigation principale (menu)">
              <Liens />
              <Link to="/visite" className="bouton bouton-principal">Entrer dans le musée</Link>
            </nav>
          </details>
        </div>
      </div>
      <nav className="entete-nav" aria-label="Navigation principale">
        <div className="conteneur"><Liens /></div>
      </nav>
    </header>
  );
}
