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

/** Liens vers les pages du musée sur grand écran (barre de liens). */
export function NavPrincipale() {
  return (
    <nav className="entete-nav" aria-label="Navigation principale">
      <Liens liens={LIENS} />
    </nav>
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
  const { pathname } = useLocation();
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);
  const estVisiteGuidee = /^\/visite-guidee(\/|$)/.test(pathname);

  if (estVisiteGuidee) {
    return (
      <header className="entete">
        <div className="conteneur entete-haut">
          <Link to="/" className="entete-accueil" aria-label="Musée 2046, accueil"><Logo taille={40} devise /></Link>
          <NavPrincipale />
          <button type="button" className="entete-reglages" aria-haspopup="dialog" onClick={ouvrirReglages}>
            Accessibilité
          </button>
          <MenuPrincipal />
        </div>
      </header>
    );
  }

  return (
    <header className="entete-visite">
      <div className="hud-capsule entete-capsule">
        <Link to="/" className="hud-marque" aria-label="Musée 2046, accueil"><Logo /></Link>
        <nav className="hud-nav entete-capsule-nav" aria-label="Navigation principale">
          {LIENS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.exact} className="hud-texte">
              {l.texte}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="hud-quitter" aria-haspopup="dialog" onClick={ouvrirReglages}>
          <Icone nom="reglages" taille={15} />
          <span>Réglages</span>
        </button>
        <MenuPrincipal />
      </div>
    </header>
  );
}
