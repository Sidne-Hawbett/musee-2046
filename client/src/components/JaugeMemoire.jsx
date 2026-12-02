import { useId } from 'react';
import { useProgression } from '../stores/memoire.js';

export default function JaugeMemoire({ compacte = false }) {
  const { pourcentage, nombre, total } = useProgression();
  const id = useId();
  return (
    <div className={`jauge${compacte ? ' jauge-compacte' : ''}`}>
      <span id={id} className="jauge-libelle">Mémoire restaurée</span>
      <div
        className="jauge-piste"
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pourcentage}
        aria-valuetext={`${pourcentage} % : ${nombre} œuvres restaurées sur ${total}`}
      >
        <div className="jauge-remplissage" style={{ width: `${pourcentage}%` }} />
      </div>
      <span className="jauge-valeur" aria-hidden="true">{pourcentage} %</span>
      {!compacte && <span className="discret">{nombre} / {total} œuvres</span>}
    </div>
  );
}
