import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { prioritaires, useInterets } from '../stores/interets.js';
import { useDecor } from '../utils/photo.js';
import Planche from './Planche.jsx';

function Tuile({ salle, pourVous, Titre }) {
  const decor = useDecor(salle);
  return (
    <li>
      <article className="carte tuile">
        <span className="tuile-image" aria-hidden="true">
          {decor
            ? <span style={{ '--image': `url("${decor}")` }} />
            : <Planche oeuvre={{ id: `salle-${salle.id}` }} couleur={salle.couleur} decorative />}
        </span>
        <div className="cartel">
          <Titre className="cartel-titre"><Link to={`/salles/${salle.id}`} className="carte-lien">{salle.nom}</Link></Titre>
          <p className="cartel-meta">{salle.nombreOeuvres} œuvres{pourVous && ' · Pour vous'}</p>
        </div>
      </article>
    </li>
  );
}

// Les salles en grandes tuiles photo ; les centres d'intérêt passent en tête.
export default function TuilesSalles({ niveau = 3 }) {
  const salles = useMusee((s) => s.salles);
  const choisies = useInterets((s) => s.salles);
  return (
    <ul className="tuiles">
      {prioritaires(salles, choisies).map((s) => (
        <Tuile key={s.id} salle={s} pourVous={choisies.includes(s.id)} Titre={`h${niveau}`} />
      ))}
    </ul>
  );
}
