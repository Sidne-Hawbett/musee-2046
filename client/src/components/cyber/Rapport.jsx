import { Link } from 'react-router-dom';
import { bilan, formaterDuree } from '../../stores/cyber.js';
import Coffre from './Coffre.jsx';

// Fin de mission : le message du Voyageur et le rapport d'incident du joueur.
export default function Rapport({ mission, dossiers, stats, onRecommencer }) {
  const total = mission.niveaux.length;
  const b = bilan(stats, total);
  const fin = dossiers[total]?.fin;
  // Le nom du pirate : les morceaux de sa signature, remis dans l'ordre des coffres.
  const pieces = mission.niveaux.map((v) => dossiers[v.n]?.fragment?.piece).filter(Boolean);
  const pirate = pieces.length === total ? pieces.join('') : null;

  return (
    <section className="cyber-niveau cyber-fin" aria-labelledby="cyber-fin">
      <div className="cyber-niveau-texte">
        <p className="surtitre">Mission accomplie · rapport d'incident clos</p>
        <h2 id="cyber-fin" tabIndex={-1}>Mémoire restaurée</h2>
        {fin && (
          <blockquote className="cyber-souvenir cyber-souvenir-final">
            <p>{fin}</p>
            <footer>Le Voyageur, de retour de 2046</footer>
          </blockquote>
        )}

        {pirate && (
          <figure className="cyber-signature">
            <figcaption className="cyber-signature-titre">La signature du pirate, remise dans l'ordre</figcaption>
            <ol className="cyber-signature-morceaux" aria-label="Les morceaux, coffre par coffre">
              {pieces.map((p, i) => (
                <li key={i}><span className="visuellement-cache">Coffre {i + 1} : </span><span className="cyber-fragment-piece">{p}</span></li>
              ))}
            </ol>
            <p className="cyber-signature-nom"><span aria-hidden="true">= </span>{pirate}</p>
          </figure>
        )}

        <div className="cyber-rapport">
          <p className="cyber-rang">
            <span className="cyber-rang-surtitre">Votre rang</span>
            <strong>{b.rang.nom}</strong>
            <span>{b.rang.texte}</span>
          </p>
          <dl className="cyber-chiffres">
            <div><dt>Coffres ouverts</dt><dd>{total} / {total}</dd></div>
            <div><dt>Essais</dt><dd>{b.essais}<span className="discret"> dont {b.rates} raté{b.rates > 1 ? 's' : ''}</span></dd></div>
            <div><dt>Indices</dt><dd>{b.indices}</dd></div>
            <div><dt>Bonnes décisions</dt><dd>{b.decisions.bonnes} / {b.decisions.total}</dd></div>
            <div><dt>Durée</dt><dd>{formaterDuree(b.duree)}</dd></div>
          </dl>
          <div className="cyber-defile" role="region" aria-label="Détail par coffre" tabIndex={0}>
          <table className="cyber-table">
            <caption>Détail par coffre</caption>
            <thead><tr><th scope="col">Coffre</th><th scope="col">Domaine</th><th scope="col">Essais</th><th scope="col">Indices</th><th scope="col">Décision</th></tr></thead>
            <tbody>
              {mission.niveaux.map((v, i) => (
                <tr key={v.n}>
                  <th scope="row">{v.n}. {v.titre}</th>
                  <td>{v.categorie}</td>
                  <td>{b.liste[i].essais}</td>
                  <td>{b.liste[i].indices}</td>
                  <td>{b.liste[i].decision === true ? 'Bonne' : b.liste[i].decision === false ? 'À revoir' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        <div className="actions">
          <Link to="/frise" className="bouton bouton-principal">Parcourir 2006 → 2046 dans la collection</Link>
          <button type="button" className="bouton" onClick={onRecommencer}>Rejouer pour monter en grade</button>
        </div>
      </div>
      <aside className="cyber-niveau-cote" aria-label="Le dernier coffre">
        <div className="cyber-carte cyber-fiche">
          <p className="cyber-carte-titre">Pièce exposée</p>
          <div className="cyber-niveau-visuel"><Coffre etat="ouvert" /></div>
          <p className="cyber-fiche-nom">Les {total} coffres sont ouverts</p>
        </div>
      </aside>
    </section>
  );
}
