import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { oeuvresDeSalle, trouverOeuvre, useMusee } from '../stores/musee.js';
import { ecrireStockage, lireStockage } from '../utils/stockage.js';
import { useTitre } from '../hooks/useTitre.js';
import { OeuvreRiche } from '../components/ElementRiche.jsx';

export default function CoupDeCoeur() {
  useTitre('Coup de cœur du public');
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const [votes, setVotes] = useState([]);
  const [choix, setChoix] = useState('');
  const [retour, setRetour] = useState({ message: '', erreur: false });
  const [envoi, setEnvoi] = useState(false);
  const [aVote, setAVote] = useState(() => lireStockage('musee2046.vote', null));

  const charger = useCallback(async () => {
    try {
      const r = await fetch('/api/votes');
      if (r.ok) setVotes(await r.json());
    } catch {
      /* on garde le dernier classement connu */
    }
  }, []);

  useEffect(() => {
    charger();
    // Classement « en direct » : actualisation toutes les 10 secondes tant que la page est visible
    const minuteur = setInterval(() => !document.hidden && charger(), 10000);
    return () => clearInterval(minuteur);
  }, [charger]);

  async function voter(e) {
    e.preventDefault();
    if (!choix || envoi) return;
    setEnvoi(true);
    setRetour({ message: '', erreur: false });
    try {
      const r = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oeuvreId: choix }),
      });
      const donnees = await r.json();
      if (r.ok) {
        setVotes(donnees);
        setAVote(choix);
        ecrireStockage('musee2046.vote', choix);
        setRetour({ message: 'Merci, votre vote est enregistré !', erreur: false });
      } else {
        setRetour({ message: donnees.erreur || 'Le vote a échoué.', erreur: true });
      }
    } catch {
      setRetour({ message: 'Impossible de joindre le serveur.', erreur: true });
    } finally {
      setEnvoi(false);
    }
  }

  const total = votes.reduce((somme, v) => somme + v.total, 0);
  const classement = votes
    .map((v) => ({ ...v, oeuvre: trouverOeuvre(oeuvres, v.oeuvreId) }))
    .filter((v) => v.oeuvre)
    .slice(0, 10);
  const dernier = aVote && trouverOeuvre(oeuvres, aVote);
  const choisie = choix && trouverOeuvre(oeuvres, choix);

  return (
    <div className="conteneur page etroit">
      <h1>Coup de cœur du public</h1>
      <p className="chapeau">Un vote par minute, sans compte.</p>

      <form className="vote" onSubmit={voter}>
        <div className="champ">
          <label htmlFor="oeuvre-vote">Mon œuvre préférée</label>
          <span className="deroulant">
            <select id="oeuvre-vote" required value={choix} onChange={(e) => setChoix(e.target.value)}>
              <option value="" disabled>Choisir une œuvre…</option>
              {salles.map((s) => (
                <optgroup key={s.id} label={s.nom}>
                  {oeuvresDeSalle(oeuvres, s.id).map((o) => <option key={o.id} value={o.id}>{o.titre}</option>)}
                </optgroup>
              ))}
            </select>
          </span>
        </div>
        {/* Le menu coupe les titres longs : l'œuvre choisie se lit en entier ici. */}
        {choisie && <OeuvreRiche oeuvre={choisie} complet comme={Link} to={`/oeuvres/${choisie.id}`} />}
        <button type="submit" className="bouton bouton-principal" disabled={!choix || envoi}>Voter</button>
        {dernier && !retour.message && <p className="discret">Votre dernier vote : {dernier.titre}.</p>}
        <p className={`vote-retour${retour.erreur ? ' vote-erreur' : ''}`} role="status">{retour.message}</p>
      </form>

      <section className="section" aria-labelledby="classement">
        <div className="section-titre">
          <h2 id="classement">
            Classement en direct <span className="discret">({total} vote{total > 1 ? 's' : ''})</span>
          </h2>
        </div>
        {classement.length > 0 ? (
          <ol className="liste-nue classement">
            {classement.map((v, i) => (
              <li key={v.oeuvreId}>
                <span className="classement-rang" aria-hidden="true">{i + 1}</span>
                <Link to={`/oeuvres/${v.oeuvreId}`}>{v.oeuvre.titre}</Link>
                <span className="classement-barre" aria-hidden="true">
                  <span style={{ width: `${(v.total / classement[0].total) * 100}%` }} />
                </span>
                <span className="classement-points">{v.total}<span className="visuellement-cache"> vote{v.total > 1 ? 's' : ''}</span></span>
              </li>
            ))}
          </ol>
        ) : (
          <p>Aucun vote pour l'instant : soyez le premier !</p>
        )}
        <p className="discret">
          Sur l'hébergement gratuit, les votes repartent de zéro à chaque mise à jour du site.
        </p>
      </section>
    </div>
  );
}
