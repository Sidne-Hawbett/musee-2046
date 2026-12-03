import { Link } from 'react-router-dom';
import { oeuvresDeSalle, useMusee } from '../../stores/musee.js';

// La réponse du cadran quand la salle n'a rien pour l'année ou l'époque choisie : le dire, et
// mener aux salles qui en ont.
export default function AvisCadran({ epoque, convient, annee, parEpoque, salle, oeuvresSalle }) {
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const quand = epoque.debut == null ? 'sans date' : parEpoque ? `de l'époque « ${epoque.nom} »` : `de ${annee}`;
  // En visite guidée, la salle peut en avoir sans que le parcours s'y arrête.
  const horsParcours = oeuvresSalle.some(convient);
  const ailleurs = salles
    .filter((s) => s.id !== salle.id || horsParcours)
    .map((s) => ({ salle: s, premiere: oeuvresDeSalle(oeuvres, s.id).find(convient) }))
    .filter((x) => x.premiere);

  return (
    <>
      <p>
        {horsParcours ? `La visite guidée ne s'arrête sur aucune œuvre ${quand} dans cette salle.` : `Aucune œuvre ${quand} dans cette salle.`}
        {ailleurs.length > 0 && ' À voir dans :'}
      </p>
      {ailleurs.length > 0 && (
        <ul>
          {ailleurs.map(({ salle: s, premiere }) => (
            <li key={s.id}><Link to={`/visite/${s.id}/${premiere.id}`} replace>{s.nom}</Link></li>
          ))}
        </ul>
      )}
    </>
  );
}
