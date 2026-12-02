import { Link } from 'react-router-dom';
import { oeuvresDeSalle, useMusee } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { prioritaires, useInterets, useNomsInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';

// Plan architectural : la position des pièces est fixe (grille CSS), mais les salles
// choisies comme centres d'intérêt passent en tête de la liste.
export default function Salles() {
  useTitre('Plan du musée');
  const etat = useMusee((s) => s.etat);
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const choisies = useInterets((s) => s.salles);
  const noms = useNomsInterets();

  return (
    <div className="conteneur page">
      <p className="surtitre">Les salles</p>
      <h1>Plan du musée</h1>
      <p className="chapeau">
        Cinq salles thématiques et deux salles spéciales s'ouvrent depuis le couloir central.
      </p>
      {choisies.length > 0 && (
        <p>
          <strong>★ Vos centres d'intérêt passent en tête : {noms.join(', ')}.</strong>{' '}
          <Link to="/#interets">Modifier</Link>
        </p>
      )}
      <p><Link to="/frise">← Retourner à la frise 2006–2046</Link></p>

      {etat !== 'pret' ? (
        <p className="etat-chargement" role="status">Chargement du plan…</p>
      ) : (
        <ul className="plan">
          {prioritaires(salles, choisies).map((s) => {
            const liste = oeuvresDeSalle(oeuvres, s.id);
            const vues = liste.filter((o) => visitees.has(o.id)).length;
            return (
              <li key={s.id} className={`piece piece-${s.id}`} style={{ '--salle': s.couleur }}>
                <p className="piece-numero" aria-hidden="true">{String(salles.indexOf(s) + 1).padStart(2, '0')}</p>
                <p className="surtitre surtitre-salle">
                  {s.speciale ? 'Salle spéciale' : 'Salle thématique'}
                  {choisies.includes(s.id) && ' · ★ Pour vous'}
                </p>
                <h2><Link to={`/salles/${s.id}`} className="carte-lien">{s.nom}</Link></h2>
                <p className="discret">{s.sousTitre}</p>
                <p className="piece-compte">{vues} / {liste.length} œuvres restaurées</p>
                <span className="piece-progression" aria-hidden="true">
                  <span style={{ width: `${liste.length ? (vues / liste.length) * 100 : 0}%` }} />
                </span>
              </li>
            );
          })}
          <li className="couloir">
            <p className="surtitre">Couloir central</p>
            <h2><Link to="/frise" className="carte-lien">Couloir du temps</Link></h2>
            <p>La frise 2006–2046</p>
          </li>
        </ul>
      )}

      <section className="section encart" aria-labelledby="titre-vote">
        <h2 id="titre-vote"><Link to="/coup-de-coeur">Coup de cœur du public</Link></h2>
        <p>Votez pour votre œuvre préférée et suivez le classement en direct.</p>
      </section>
    </div>
  );
}
