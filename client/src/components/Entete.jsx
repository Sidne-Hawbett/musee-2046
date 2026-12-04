import { Link, NavLink, useLocation } from 'react-router-dom';
import { useInterface } from '../stores/interface.js';
import Icone from './Icone.jsx';
import Logo from './Logo.jsx';

const LIENS = [
  { to: '/', texte: 'Accueil', exact: true },
  { to: '/visite', texte: 'Visite' },
  { to: '/visite-guidee', texte: 'Visite guidée' },
  { to: '/salles', texte: 'Salles' },
  { to: '/frise', texte: 'Collection' },
  { to: '/quiz', texte: 'Quiz' },
  { to: '/recherche', texte: 'Rechercher' },
];

const DEFIS_SECONDAIRES = [
  { to: '/defis#cyber', texte: 'Cyber Escape Challenge' },
  { to: '/defis#televora', texte: 'Televora' },
];

// Dans le menu des petits écrans, tout est à portée.
const LIENS_MENU = [...LIENS, ...DEFIS_SECONDAIRES];

const Liens = ({ liens }) => (
  <ul>
    {liens.map((l) => (
      <li key={l.to}>
        <NavLink to={l.to} end={l.exact}>{l.texte}</NavLink>
      </li>
    ))}
  </ul>
);

/** Liens vers les pages du musée sur grand écran (barre de liens). */
export function NavPrincipale() {
  return (
    <nav className="entete-nav" aria-label="Navigation principale">
      <Liens liens={LIENS} />
    </nav>
  );
}

/** Menu des deux défis secondaires (icône menu visible sur grand écran). */
export function MenuDefis() {
  const { pathname } = useLocation();
  return (
    <details
      key={`defis-${pathname}`}
      className="menu menu-defis"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.currentTarget.open = false;
        e.currentTarget.querySelector('summary').focus();
      }}
    >
      <summary aria-label="Défis secondaires" title="Défis secondaires">
        <Icone nom="menu" taille={20} />
      </summary>
      <nav aria-label="Défis secondaires">
        <ul>
          {DEFIS_SECONDAIRES.map((d) => (
            <li key={d.to}>
              <NavLink to={d.to}>{d.texte}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}

/** Menu déroulant des petits écrans. */
export function MenuPrincipal() {
  const { pathname } = useLocation();
  // La clé referme le menu à chaque changement de page. Elle est préfixée : deux voisins
  // de même clé laissent des copies dans la page (sans erreur en production).
  return (
    <details
      key={`menu-${pathname}`}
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
  );
}

export default function Entete() {
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);

  return (
    <header className="entete">
      <div className="conteneur entete-haut">
        <Link to="/" className="entete-accueil" aria-label="Musée 2046, accueil"><Logo taille={40} devise /></Link>
        <NavPrincipale />
        <button type="button" className="entete-reglages" aria-haspopup="dialog" onClick={ouvrirReglages}>
          Accessibilité
        </button>
        <MenuDefis />
        <MenuPrincipal />
      </div>
    </header>
  );
}
