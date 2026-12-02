import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

const COLONNES = [
  {
    titre: 'Visiter',
    liens: [['/visite', 'Visite immersive'], ['/visite-guidee', 'Visite guidée'], ['/salles', 'Plan du musée']],
  },
  {
    titre: 'Explorer',
    liens: [['/frise', 'Collection 2006–2046'], ['/recherche', 'Rechercher une œuvre'], ['/quiz', 'Quiz de sortie'], ['/coup-de-coeur', 'Coup de cœur du public']],
  },
  {
    titre: 'Le musée',
    liens: [['/a-propos', 'À propos et sources'], ['/accessibilite', 'Accessibilité : partiellement conforme']],
  },
];

export default function Pied() {
  return (
    <footer className="pied">
      <div className="conteneur">
        <div className="pied-grille">
          <div className="pied-marque">
            <Logo />
          </div>
          {COLONNES.map((c) => (
            <nav key={c.titre} aria-label={`${c.titre} (pied de page)`}>
              <h2 className="surtitre">{c.titre}</h2>
              <ul className="liste-nue">
                {c.liens.map(([to, texte]) => (
                  <li key={to}><Link to={to}>{texte}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="pied-credits">
          <p>
            Musée 2046 — Nuit de l'Info 2026, 20<sup>e</sup> édition. Code sous licence MIT.
            Aucun compte, aucun cookie, aucune donnée personnelle collectée.
          </p>
          <p>Astuce de conservateur : certains souvenirs se cachent derrière ↑ ↑ ↓ ↓ ← → ← → B A.</p>
        </div>
      </div>
    </footer>
  );
}
