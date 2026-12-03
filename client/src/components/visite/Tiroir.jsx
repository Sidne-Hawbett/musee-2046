import { Link } from 'react-router-dom';
import FicheOeuvre from '../FicheOeuvre.jsx';
import Panneau from '../Panneau.jsx';

// Le panneau « Fiche » : la fiche de l'œuvre, ou la présentation de la salle à l'entrée.
export default function Tiroir({ ouvert, onFermer, oeuvre, salle, commentaire }) {
  return (
    <Panneau
      ouvert={ouvert}
      onFermer={onFermer}
      titre="Fiche"
      nom={oeuvre ? `Fiche : ${oeuvre.titre}` : `Présentation de la salle ${salle.nom}`}
      className="panneau-fiche"
    >
      {oeuvre ? (
        <FicheOeuvre key={oeuvre.id} oeuvre={oeuvre} commentaire={commentaire} niveauTitre={3} avecPlanche />
      ) : (
        <div>
          <h3>{salle.nom}</h3>
          <p className="chapeau">{salle.sousTitre}</p>
          <p className="fiche-texte">{salle.description}</p>
          <p><Link to={`/salles/${salle.id}`}>Version texte de la salle</Link></p>
        </div>
      )}
    </Panneau>
  );
}
