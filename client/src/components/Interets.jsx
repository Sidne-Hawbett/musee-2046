import { useMusee } from '../stores/musee.js';
import { useInterets, useNomsInterets } from '../stores/interets.js';

// Libellés courts des centres d'intérêt
const COURTS = {
  climat: 'Climat', sante: 'Santé', espace: 'Espace', numerique: 'Numérique',
  societe: 'Société', insolite: 'Insolite', 'science-fiction': 'Science-fiction',
};

// Centres d'intérêt (F15) : facultatifs, gardés sur l'appareil.
export default function Interets() {
  const salles = useMusee((s) => s.salles);
  const { salles: choisies, passe, basculer, passer, effacer } = useInterets();
  const noms = useNomsInterets();
  const nombre = choisies.length;

  return (
    <section id="interets" className="section" aria-labelledby="titre-interets">
      <div className="section-titre">
        <h2 id="titre-interets">Vos centres d'intérêt</h2>
        <p>Facultatif. Ils passent en tête et composent la visite guidée.</p>
      </div>
      <fieldset className="choix-interets">
        <legend className="visuellement-cache">Choisissez vos centres d'intérêt</legend>
        {salles.map((s) => (
          <label key={s.id} className="choix">
            <input type="checkbox" checked={choisies.includes(s.id)} onChange={() => basculer(s.id)} />
            <span>{COURTS[s.id] || s.nom}</span>
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="button" className="bouton bouton-petit" onClick={passer}>Passer</button>
        {nombre > 0 && (
          <button type="button" className="bouton bouton-petit" onClick={effacer}>Tout décocher</button>
        )}
      </div>
      <p className="statut-interets" role="status" aria-live="polite">
        {nombre > 0
          ? `${nombre} centre${nombre > 1 ? 's' : ''} d'intérêt choisi${nombre > 1 ? 's' : ''} : ${noms.join(', ')}.`
          : passe ? 'Pas de préférence : tout le musée est présenté.' : ''}
      </p>
    </section>
  );
}
