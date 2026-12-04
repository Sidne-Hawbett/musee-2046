import { Link } from 'react-router-dom';
import Icone from '../Icone.jsx';
import CadranTemps from '../CadranTemps.jsx';

// Écran plein cadre hors de la galerie : attente, fin de visite guidée, adresse inconnue.
export default function EcranVisite({ children }) {
  return (
    <div className="ecran-visite">
      <div className="ecran-carte">{children}</div>
      <Link to="/" className="bouton-retour ecran-fermer">
        <Icone nom="gauche" taille={20} />
        Retour à l'accueil
      </Link>
      <CadranTemps />
    </div>
  );
}
