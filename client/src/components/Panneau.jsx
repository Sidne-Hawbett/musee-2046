import { useEffect, useId, useRef } from 'react';
import Icone from './Icone.jsx';

/*
 * Le panneau latéral du musée (salles, fiche, accessibilité) : un <dialog> modal natif, avec
 * son en-tête, son bouton « Fermer » et la même largeur partout. Le focus y est retenu, Échap
 * le ferme et le focus revient au bouton d'origine. Le contenu n'existe que panneau ouvert.
 */
export default function Panneau({ ouvert, onFermer, titre, nom, className = '', children }) {
  const dialogue = useRef(null);
  const declencheur = useRef(null);
  const idTitre = useId();

  useEffect(() => {
    const d = dialogue.current;
    if (ouvert && !d.open) {
      declencheur.current = document.activeElement;
      d.showModal();
    } else if (!ouvert && d.open) d.close();
  }, [ouvert]);

  return (
    <dialog
      ref={dialogue}
      className={`panneau ${className}`.trim()}
      aria-labelledby={nom ? undefined : idTitre}
      aria-label={nom}
      onClose={() => {
        onFermer();
        declencheur.current?.focus?.();
      }}
      onClick={(e) => e.target === dialogue.current && onFermer()}
    >
      {ouvert && (
        <>
          <div className="panneau-entete">
            <h2 id={idTitre} className="panneau-titre">{titre}</h2>
            <button type="button" className="panneau-fermer" onClick={onFermer} autoFocus>
              Fermer <Icone nom="fermer" taille={16} />
            </button>
          </div>
          <div className="panneau-corps">{children}</div>
        </>
      )}
    </dialog>
  );
}
