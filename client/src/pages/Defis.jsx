import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import Icone from '../components/Icone.jsx';

export default function Defis() {
  useTitre('Défis secondaires');

  return (
    <div className="conteneur page etroit">
      <div className="section-titre">
        <h1>Défis secondaires</h1>
        <p>Découvrez les deux défis secondaires du Musée 2046.</p>
      </div>

      <div className="grille-cartes">
        <article id="cyber" className="carte" style={{ padding: 'var(--e-5)', border: '1px solid var(--filet)' }}>
          <h2>Défi 1 · Cyber Escape Challenge</h2>
          <p>Relevez les épreuves de cybersécurité et débloquez les accès du musée du futur.</p>
          <p className="actions">
            <Link to="/salles/numerique" className="bouton bouton-principal">
              Explorer la salle Numérique <Icone nom="fleche" taille={18} />
            </Link>
          </p>
        </article>

        <article id="televora" className="carte" style={{ padding: 'var(--e-5)', border: '1px solid var(--filet)' }}>
          <h2>Défi 2 · Televora</h2>
          <p>Plongez dans l'expérience Televora et explorez les récits de demain.</p>
          <p className="actions">
            <Link to="/visite" className="bouton bouton-principal">
              Ouvrir la visite <Icone nom="fleche" taille={18} />
            </Link>
          </p>
        </article>
      </div>

      <p className="section actions">
        <Link to="/quiz" className="bouton bouton-principal">
          Accéder au Quiz <Icone nom="fleche" taille={18} />
        </Link>
      </p>
    </div>
  );
}
