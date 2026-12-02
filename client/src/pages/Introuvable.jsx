import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';

export default function Introuvable() {
  useTitre('Page introuvable');
  return (
    <div className="conteneur page etroit">
      <h1>Souvenir introuvable</h1>
      <p className="chapeau">Cette page s'est effacée de notre mémoire… ou n'a jamais existé.</p>
      <p><Link to="/" className="bouton bouton-principal">Retour à l'accueil</Link></p>
    </div>
  );
}
