import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

const LIENS = [
  ['/quiz', 'Quiz de sortie'],
  ['/coup-de-coeur', 'Coup de cœur du public'],
  ['/a-propos', 'À propos et sources'],
  ['/accessibilite', 'Accessibilité : partiellement conforme'],
];

export default function Pied() {
  return (
    <footer className="pied">
      <div className="conteneur">
        <div className="pied-haut">
          <Logo />
          <nav aria-label="Liens de pied de page">
            <ul className="liste-nue">
              {LIENS.map(([to, texte]) => (
                <li key={to}><Link to={to}>{texte}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="pied-credits">
          Nuit de l'Info 2026. Code sous licence MIT. Aucune donnée personnelle.
          Un secret : ↑ ↑ ↓ ↓ ← → ← → B A.
        </p>
      </div>
    </footer>
  );
}
