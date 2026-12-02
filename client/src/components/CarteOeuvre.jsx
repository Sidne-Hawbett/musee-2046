import { Link } from 'react-router-dom';
import { anneeTexte, useSalle } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { useInterets } from '../stores/interets.js';
import Planche from './Planche.jsx';

// Une carte : la photo, le titre, l'année. Rien d'autre.
export default function CarteOeuvre({ oeuvre, niveau = 3 }) {
  const salle = useSalle(oeuvre.salle);
  const visitee = useEstVisitee(oeuvre.id);
  const effacement = useReglages(effacementActif);
  // Mise en avant (F15) : en toutes lettres, jamais par la couleur seule.
  const pourVous = useInterets((s) => s.salles.includes(oeuvre.salle));
  // Seule l'image d'une œuvre non visitée est en sépia ; titre et texte restent lisibles.
  const effacee = !visitee && effacement;
  const Titre = `h${niveau}`;

  return (
    <article className="carte">
      <Planche oeuvre={oeuvre} couleur={salle?.couleur} effacee={effacee} decorative />
      <div className="cartel">
        <Titre className="cartel-titre">
          <Link to={`/oeuvres/${oeuvre.id}`} className="carte-lien">
            {oeuvre.titre}
            {effacee && <span className="visuellement-cache"> (souvenir à restaurer)</span>}
            {visitee && <span className="visuellement-cache"> (déjà visitée)</span>}
          </Link>
        </Titre>
        <p className="cartel-meta">
          {anneeTexte(oeuvre)}
          {pourVous && ' · Pour vous'}
        </p>
      </div>
    </article>
  );
}
