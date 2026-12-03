import { Link, NavLink, useLocation } from 'react-router-dom';
import { useInterface } from '../stores/interface.js';
import Icone from './Icone.jsx';
import Logo from './Logo.jsx';
import CadranTemps from './CadranTemps.jsx';

const LIENS = [
  { to: '/visite', texte: 'Visite', exact: true },
  { to: '/visite-guidee', texte: 'Visite guidée' },
  { to: '/salles', texte: 'Salles' },
  { to: '/frise', texte: 'Collection' },
  { to: '/recherche', texte: 'Rechercher' },
];
// Dans le menu des petits écrans, tout est à portée.
const LIENS_MENU = [...LIENS, { to: '/quiz', texte: 'Quiz' }, { to: '/coup-de-coeur', texte: 'Coup de cœur' }];

const Liens = ({ liens }) => (
  <ul>
    {liens.map((l) => (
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
        <nav className="entete-nav" aria-label="Navigation principale">
          <Liens liens={LIENS} />
        </nav>
        {/* L'accueil a son grand cadran, la collection son axe. La clé referme le volet. */}
        {!/^\/(frise\/?)?$/.test(pathname) && <CadranTemps key={pathname} variante="puce" />}
        <button type="button" className="entete-reglages" aria-haspopup="dialog" onClick={ouvrirReglages}>
          Accessibilité
        </button>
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
          <summary><Icone nom="menu" taille={18} /> Menu</summary>
          <nav aria-label="Navigation principale (menu)">
            <Liens liens={LIENS_MENU} />
          </nav>
        </details>
      </div>
    </header>
  );
}
