import { paroleDisponible, useParole } from '../hooks/useParole.js';
import Icone from './Icone.jsx';

export default function LectureAudio({ segments, libelle = 'Écouter cette fiche', className = 'bouton' }) {
  const { etat, statut, lire, pauseReprise, arreter } = useParole(segments);

  if (!paroleDisponible) {
    return <p className="discret">La lecture audio n'est pas disponible dans ce navigateur.</p>;
  }
  return (
    <div className="actions" role="group" aria-label={libelle}>
      {etat === 'arret' ? (
        <button type="button" className={className} onClick={lire}>
          <Icone nom="audio" /> {libelle}
        </button>
      ) : (
        <>
          <button type="button" className={className} onClick={pauseReprise}>
            <Icone nom={etat === 'pause' ? 'lecture' : 'pause'} /> {etat === 'pause' ? 'Reprendre' : 'Pause'}
          </button>
          <button type="button" className={className} onClick={arreter}>
            <Icone nom="stop" /> Arrêter
          </button>
        </>
      )}
      <span className="visuellement-cache" role="status">{statut}</span>
    </div>
  );
}
