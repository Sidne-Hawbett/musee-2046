// La liste des raccourcis clavier, ouverte par « ? » ou depuis le menu du compte. Un raccourci
// d'un seul caractère doit pouvoir se couper (WCAG 2.1.4) : la case en bas le fait.
import { useEffect, useId, useRef } from 'react';

const CLE = 'musee2046.admin.touche-aide';

export const toucheAideActive = () => localStorage.getItem(CLE) !== 'non';

const RACCOURCIS = [
  { touches: ['Ctrl', 'K'], effet: 'Rechercher une œuvre, une salle ou une page' },
  { touches: ['↑', '↓', 'Entrée'], effet: 'Choisir un résultat de la recherche et l\'ouvrir', suite: true },
  { touches: ['Ctrl', 'S'], effet: 'Enregistrer la fiche affichée' },
  { touches: ['Échap'], effet: 'Fermer une fenêtre ou un menu' },
  { touches: ['?'], effet: 'Afficher cette liste' },
];

export default function Raccourcis({ ouverte, onFermer, active, onActive }) {
  const dialogue = useRef(null);
  const fermer = useRef(null);
  const idTitre = useId();

  useEffect(() => {
    if (ouverte && !dialogue.current.open) {
      dialogue.current.showModal();
      fermer.current.focus();
    } else if (!ouverte && dialogue.current.open) dialogue.current.close();
  }, [ouverte]);

  function basculer(oui) {
    if (oui) localStorage.removeItem(CLE);
    else localStorage.setItem(CLE, 'non');
    onActive(oui);
  }

  return (
    <dialog ref={dialogue} className="dialogue admin-confirmation bo-aide" aria-labelledby={idTitre} onClose={onFermer} onClick={(e) => e.target === dialogue.current && onFermer()}>
      <h2 id={idTitre}>Raccourcis clavier</h2>
      <dl>
        {RACCOURCIS.map((r) => (
          <div key={r.effet}>
            <dt>
              {r.touches.map((t, i) => (
                <span key={t}>{i > 0 && <span className="bo-plus">{r.suite ? ' ' : ' + '}</span>}<kbd>{t}</kbd></span>
              ))}
            </dt>
            <dd>{r.effet}</dd>
          </div>
        ))}
      </dl>
      <p className="admin-aide">Sur Mac, la touche ⌘ remplace Ctrl.</p>
      <label className="option">
        <input type="checkbox" checked={active} onChange={(e) => basculer(e.target.checked)} />
        <span>Ouvrir cette liste avec la touche « ? »</span>
      </label>
      <div className="actions">
        <button ref={fermer} type="button" className="bouton" onClick={onFermer}>Fermer</button>
      </div>
    </dialog>
  );
}
