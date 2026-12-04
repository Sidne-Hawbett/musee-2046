import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { contrasteEffectif, mouvementReduitEffectif, useReglages } from '../../stores/reglages.js';
import Coffre from './Coffre.jsx';
import Icone from '../Icone.jsx';

const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// Un coffre : l'énoncé, les pièces à examiner, les indices à la demande et la réponse.
// La réponse part au serveur, qui seul peut ouvrir le coffre ; elle n'est gardée nulle part.
export default function Niveau({ niveau, total, jetonPrecedent, onReussite, onBrecheFermee, onSuivant }) {
  const { n } = niveau;
  const anime = useReglages((s) => !mouvementReduitEffectif(s) && !contrasteEffectif(s));
  const [reponse, setReponse] = useState('');
  const [etat, setEtat] = useState('scelle'); // scelle | essai | echec | ouvert
  const [retour, setRetour] = useState('');
  const [indices, setIndices] = useState(0);
  const [copie, setCopie] = useState(false);
  const suivant = useRef(null);
  const dernier = n === total;

  // Le bouton pour continuer reçoit le focus dès que le coffre est ouvert.
  useEffect(() => {
    if (etat === 'ouvert') suivant.current?.focus();
  }, [etat]);

  async function tenter(e) {
    e.preventDefault();
    if (!reponse.trim() || etat === 'essai') return;
    setEtat('essai');
    setRetour('Le cadran tourne…');
    try {
      const [res] = await Promise.all([
        fetch(`/api/cyber/niveaux/${n}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(n > 1 ? { reponse, jeton: jetonPrecedent } : { reponse }),
        }),
        pause(anime ? 1100 : 0), // le temps de voir tourner le cadran
      ]);
      const corps = await res.json().catch(() => ({}));
      if (res.status === 403) {
        onBrecheFermee();
        return;
      }
      if (!res.ok) {
        setEtat('echec');
        setRetour(corps.erreur || 'Le coffre ne répond pas. Réessayez dans un instant.');
        return;
      }
      if (!corps.reussi) {
        setEtat('echec');
        setRetour('✘ Le coffre résiste : ce n\'est pas la bonne combinaison. Relisez les pièces, ou demandez un indice.');
        return;
      }
      setReponse('');
      setEtat('ouvert');
      setRetour(`✔ Coffre ${n} ouvert ! Un souvenir revient : « ${corps.dossier.titre} ».`);
      onReussite(n, corps.jeton, corps.dossier);
    } catch {
      setEtat('echec');
      setRetour('Le musée ne répond pas. Vérifiez la connexion et réessayez.');
    }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(niveau.message);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  }

  const ouvert = etat === 'ouvert';
  const idQuestion = `question-${n}`;

  return (
    <section className="cyber-niveau" aria-labelledby={`titre-coffre-${n}`}>
      <div className="cyber-niveau-visuel">
        <Coffre etat={etat} numero={n} />
        <p className="cyber-etat">
          <span className={`cyber-pastille${ouvert ? ' cyber-pastille-ouverte' : ''}`}>{ouvert ? 'Ouvert' : 'Scellé'}</span>
          {niveau.categorie}
        </p>
      </div>

      <div className="cyber-niveau-texte">
        <p className="surtitre">Coffre {n} sur {total}</p>
        <h2 id={`titre-coffre-${n}`} tabIndex={-1}>{niveau.titre}</h2>
        <p className="cyber-enonce">{niveau.enonce}</p>

        {niveau.message && (
          <figure className="cyber-piece cyber-message">
            <figcaption>Le message du pirate, chiffré</figcaption>
            <pre lang="fr">{niveau.message}</pre>
            <button type="button" className="bouton bouton-petit" onClick={copier}>
              {copie ? 'Message copié' : 'Copier le message'}
            </button>
          </figure>
        )}

        {niveau.ressources?.length > 0 && (
          <ul className="cyber-ressources">
            {niveau.ressources.map((r) => (
              <li key={r.texte}>
                {r.lien && (
                  <Link to={r.lien} className="lien-fleche">{r.texte} <Icone nom="fleche" taille={18} /></Link>
                )}
                {r.fichier && r.alt && (
                  <figure className="cyber-piece cyber-photo">
                    <img src={r.fichier} alt={r.alt} loading="lazy" width="640" height="427" />
                    <figcaption>
                      <a href={r.fichier} download className="lien-fleche">{r.texte} <Icone nom="fleche" taille={18} /></a>
                      <span className="discret">{r.credit}</span>
                    </figcaption>
                  </figure>
                )}
                {r.fichier && !r.alt && (
                  <a href={r.fichier} target="_blank" rel="noopener" className="lien-fleche">
                    {r.texte}<span className="visuellement-cache"> (nouvel onglet)</span> <Icone nom="fleche" taille={18} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

        {niveau.indices?.length > 0 && !ouvert && (
          <div className="cyber-indices">
            <ol aria-live="polite">
              {niveau.indices.slice(0, indices).map((t, i) => (
                <li key={t}><strong>Indice {i + 1}.</strong> {t}</li>
              ))}
            </ol>
            {indices < niveau.indices.length && (
              <button type="button" className="lien-bouton" onClick={() => setIndices(indices + 1)}>
                Demander un indice au Voyageur ({indices + 1} sur {niveau.indices.length})
              </button>
            )}
          </div>
        )}

        {!ouvert ? (
          <form className="cyber-formulaire" onSubmit={tenter} noValidate>
            <label htmlFor={idQuestion}>{niveau.question}</label>
            <div className="cyber-saisie">
              <input
                id={idQuestion}
                type="text"
                value={reponse}
                onChange={(e) => { setReponse(e.target.value); if (etat === 'echec') setEtat('scelle'); }}
                maxLength={100}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={etat === 'echec' || undefined}
                aria-describedby={`retour-${n}`}
              />
              <button type="submit" className="bouton bouton-principal" disabled={!reponse.trim() || etat === 'essai'} aria-busy={etat === 'essai'}>
                {etat === 'essai' ? 'Ouverture…' : 'Tenter d\'ouvrir'}
              </button>
            </div>
            <p id={`retour-${n}`} role="status" className={`cyber-retour${etat === 'echec' ? ' cyber-retour-echec' : ''}`}>{retour}</p>
          </form>
        ) : (
          <div className="cyber-reussite">
            <p role="status" className="cyber-retour cyber-retour-reussite">{retour}</p>
            <button ref={suivant} type="button" className="bouton bouton-principal" onClick={onSuivant}>
              {dernier ? 'Écouter le dernier message du Voyageur' : `Passer au coffre ${n + 1}`}
              <Icone nom="fleche" taille={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
