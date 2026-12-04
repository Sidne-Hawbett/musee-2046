import { paroleDisponible, useParole } from '../../hooks/useParole.js';

// Le Voyageur, guide de l'enquête, présenté comme la « note du conservateur » d'une exposition :
// il parle à chaque étape (arrivée, erreur, indice, réussite, décision). Sa réplique est
// annoncée poliment aux lecteurs d'écran et peut être lue à voix haute par le navigateur.
export default function Voyageur({ replique, humeur = 'calme' }) {
  const { etat, lire, arreter } = useParole(replique ? [replique] : []);
  if (!replique) return null;
  return (
    <section className={`cyber-carte cyber-voyageur cyber-voyageur-${humeur}`} aria-label="Note du Voyageur">
      <p className="cyber-carte-titre" aria-hidden="true">Note du Voyageur</p>
      <div className="cyber-voyageur-identite">
        <svg className="cyber-voyageur-portrait" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle cx="32" cy="32" r="30" />
          {/* Un sablier : le Voyageur vient du temps */}
          <path d="M22 16h20M22 48h20M24 16c0 9 8 11 8 16s-8 7-8 16M40 16c0 9-8 11-8 16s8 7 8 16" />
          <path className="cyber-voyageur-sable" d="M28 44h8l-4-5z" />
        </svg>
        <p className="cyber-voyageur-nom">Le Voyageur<span>Revenu de 2046</span></p>
      </div>
      <p className="cyber-voyageur-texte" aria-live="polite">« {replique} »</p>
      {paroleDisponible && (
        <button type="button" className="cyber-pastille-bouton" onClick={etat === 'arret' ? lire : arreter}>
          {etat === 'arret' ? 'Écouter' : 'Arrêter'}
        </button>
      )}
    </section>
  );
}
