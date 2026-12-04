import { Link } from 'react-router-dom';
import Icone from './Icone.jsx';

/** Lien visible vers l'accueil, en haut de chaque page (sauf l'accueil lui-même). */
export default function BoutonRetour() {
  return (
    <div className="conteneur barre-retour">
      <Link to="/" className="bouton-retour">
        <Icone nom="gauche" taille={20} />
        Retour à l'accueil
      </Link>
    </div>
  );
}
