import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { prioritaires, useInterets } from '../stores/interets.js';
import { useDecor } from '../utils/photo.js';
import { Absente } from './Planche.jsx';

function Tuile({ salle, numero, pourVous, Titre }) {
  const decor = useDecor(salle);
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const liste = oeuvres.filter((o) => o.salle === salle.id);
  const restaurees = liste.filter((o) => visitees.has(o.id)).length;
  return (
    <li>
      <article className="carte tuile">
        <span className="tuile-image" aria-hidden="true">
          {decor
            ? <span style={{ '--image': `url("${decor}")` }} />
            : <span className="tuile-vide" style={{ '--teinte': salle.couleur }}><Absente marque={numero} /></span>}
        </span>
        <div className="cartel">
          <Titre className="cartel-titre"><Link to={`/salles/${salle.id}`} className="carte-lien">{salle.nom}</Link></Titre>
          <p className="cartel-meta">
            <strong>{salle.nombreOeuvres} œuvres</strong> · {restaurees}/{liste.length} restaurée{liste.length > 1 ? 's' : ''}
            {pourVous && ' · Pour vous'}
          </p>
          <span className="tuile-jauge" aria-hidden="true"><span style={{ width: `${liste.length ? (restaurees / liste.length) * 100 : 0}%` }} /></span>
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
        <Tuile key={s.id} salle={s} numero={salles.indexOf(s) + 1} pourVous={choisies.includes(s.id)} Titre={`h${niveau}`} />
      ))}
    </ul>
  );
}
