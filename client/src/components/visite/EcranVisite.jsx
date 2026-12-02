import { Link } from 'react-router-dom';
import Icone from '../Icone.jsx';
import CadranTemps from '../CadranTemps.jsx';

// Écran plein cadre hors de la galerie : attente, fin de visite guidée, adresse inconnue.
export default function EcranVisite({ children }) {
  return (
    <div className="ecran-visite">
      <div className="ecran-carte">{children}</div>
      <Link to="/" className="hud-icone ecran-fermer" aria-label="Quitter la visite">
        <Icone nom="fermer" taille={24} />
      </Link>
      <CadranTemps />
    </div>
  );
}
