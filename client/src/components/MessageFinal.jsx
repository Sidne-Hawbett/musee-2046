import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMemoire } from '../stores/memoire.js';
import { useMusee } from '../stores/musee.js';
import { BoutonFermer } from './Panneau.jsx';
import LectureAudio from './LectureAudio.jsx';

export default function MessageFinal() {
  const dialogue = useRef(null);
  const marquerVu = useMemoire((s) => s.marquerMessageFinalVu);
  const fin = useMusee((s) => s.recit.fin);
  const naviguer = useNavigate();

  // Un court délai laisse voir la restauration du dernier souvenir.
  useEffect(() => {
    const t = setTimeout(() => !dialogue.current.open && dialogue.current.showModal(), 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <dialog ref={dialogue} className="dialogue dialogue-final" aria-labelledby="titre-final" onClose={marquerVu}>
      <div className="panneau-entete">
        <h2 id="titre-final" className="panneau-titre">Nos souvenirs du futur sont sauvés !</h2>
        <BoutonFermer onClick={() => dialogue.current.close()} />
      </div>
      <div className="panneau-corps">
        <p>
          Grâce à vous, les 40 ans de réussites de l'Humanité ne s'effaceront pas. En 2046, l'IA
          qui nous avait projetés dans le futur nous laisse un dernier message :
        </p>
        <blockquote className="fiche-souvenir">
          <p>
            « Le futur que vous venez de voir n'est pas écrit. Chaque invention de cette exposition
            est partie d'une idée de 2026. La prochaine pourrait être la vôtre. »
          </p>
        </blockquote>
        <p>Une salle secrète vient de s'ouvrir…</p>
        <LectureAudio segments={[fin]} libelle="Écouter le Voyageur" />
        <div className="actions panneau-actions">
          <button
            type="button"
            className="bouton bouton-principal"
            onClick={() => {
              marquerVu();
              naviguer('/vingt-ans');
            }}
          >
            Entrer dans la salle secrète
          </button>
          <Link to="/quiz" className="bouton" onClick={marquerVu}>Faire le quiz de sortie</Link>
        </div>
      </div>
    </dialog>
  );
}
