import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { contrasteEffectif, mouvementReduitEffectif, useReglages } from '../../stores/reglages.js';
import { useCyber } from '../../stores/cyber.js';
import Coffre from './Coffre.jsx';
import Courriels from './Courriels.jsx';
import BoiteAOutils from './Outils.jsx';
import Voyageur from './Voyageur.jsx';
import Decision from './Decision.jsx';
import { jouer } from './sons.js';
import Icone from '../Icone.jsx';

const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// Un coffre : l'énoncé, les pièces à examiner, les outils, les indices et la réponse.
// La réponse part au serveur, qui seul peut ouvrir le coffre ; elle n'est gardée nulle part.
// Le Voyageur réagit à chaque étape ; une fois le coffre ouvert, il montre le fragment trouvé
// et pose une décision de sécurité avant de passer au coffre suivant.
export default function Niveau({ niveau, total, voix = {}, jetonPrecedent, onReussite, onBrecheFermee, onSuivant }) {
  const { n } = niveau;
  const anime = useReglages((s) => !mouvementReduitEffectif(s) && !contrasteEffectif(s));
  const stat = useCyber((s) => s.stats[n]) || { essais: 0, indices: 0 };
  const { commencer, compterEssai, demanderIndice, decider } = useCyber.getState();
  const dejaDecide = useCyber((s) => s.stats[n]?.decision);
  const [dossier, setDossier] = useState(null);
  const [replique, setReplique] = useState({ texte: niveau.voyageur?.arrivee, humeur: 'calme' });
  const echecs = useRef(0);
  const [reponse, setReponse] = useState('');
  const [etat, setEtat] = useState('scelle'); // scelle | essai | echec | ouvert
  const [retour, setRetour] = useState('');
  const [copie, setCopie] = useState(false);
  const suivant = useRef(null);
  const dernier = n === total;
  const indices = Math.min(stat.indices, niveau.indices?.length ?? 0);

  useEffect(() => { commencer(n); }, [commencer, n]);

  // Le bouton pour continuer reçoit le focus quand la décision est prise.
  const decide = typeof dejaDecide === 'boolean' || !dossier?.decision;
  useEffect(() => {
    if (etat === 'ouvert' && decide) suivant.current?.focus();
  }, [etat, decide]);

  function indice() {
    demanderIndice(n);
    setReplique({ texte: voix.indice, humeur: 'calme' });
  }

  function choisir(bonne) {
    decider(n, bonne);
    jouer(bonne ? 'bonne' : 'ratee');
    setReplique({ texte: bonne ? voix.decisionBonne : voix.decisionRatee, humeur: bonne ? 'joyeux' : 'inquiet' });
  }

  async function tenter(e) {
    e.preventDefault();
    if (!reponse.trim() || etat === 'essai') return;
    setEtat('essai');
    setRetour('Le cadran tourne…');
    jouer('cadran');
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
        jouer('echec');
        setEtat('echec');
        setRetour(corps.erreur || 'Le coffre ne répond pas. Réessayez dans un instant.');
        return;
      }
      compterEssai(n);
      if (!corps.reussi) {
        jouer('echec');
        const liste = voix.echecs || [];
        if (liste.length) setReplique({ texte: liste[echecs.current++ % liste.length], humeur: 'inquiet' });
        setEtat('echec');
        setRetour('✘ Le coffre résiste : ce n\'est pas la bonne combinaison. Relisez les pièces, ou demandez un indice.');
        return;
      }
      setReponse('');
      setDossier(corps.dossier);
      jouer('ouverture');
      setReplique({ texte: niveau.voyageur?.reussite, humeur: 'joyeux' });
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
      <div className="cyber-niveau-texte">
        <p className="surtitre">Coffre {n} sur {total} · {niveau.categorie}</p>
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

        {niveau.courriels && <Courriels courriels={niveau.courriels} />}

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

        {!ouvert && <BoiteAOutils niveau={niveau} />}

        {niveau.indices?.length > 0 && !ouvert && (
          <div className="cyber-indices">
            <ol aria-live="polite">
              {niveau.indices.slice(0, indices).map((t, i) => (
                <li key={t}><strong>Indice {i + 1}.</strong> {t}</li>
              ))}
            </ol>
            {indices < niveau.indices.length && (
              <button type="button" className="lien-bouton" onClick={indice}>
                Demander un indice au Voyageur ({indices + 1} sur {niveau.indices.length}, compte dans le bilan)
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
                autoCapitalize="none"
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
            {dossier?.fragment && (
              <figure className="cyber-fragment">
                <p className="cyber-fragment-piece" aria-hidden="true">{dossier.fragment.piece}</p>
                <figcaption>
                  <span className="cyber-fragment-titre">Fragment retrouvé : <span className="visuellement-cache">{dossier.fragment.piece}</span></span>
                  {dossier.fragment.texte}
                </figcaption>
              </figure>
            )}
            {dossier?.decision && <Decision decision={dossier.decision} dejaPrise={dejaDecide} onDecider={choisir} />}
            {decide && (
              <button ref={suivant} type="button" className="bouton bouton-principal" onClick={onSuivant}>
                {dernier ? 'Lire le rapport de mission' : `Passer au coffre ${n + 1}`}
                <Icone nom="fleche" taille={18} />
              </button>
            )}
          </div>
        )}
      </div>
      {/* La colonne : la fiche du coffre, comme le cartel d'une œuvre, et la note du Voyageur */}
      <aside className="cyber-niveau-cote" aria-label={`Coffre ${n} : fiche et Voyageur`}>
        <div className="cyber-carte cyber-fiche">
          <p className="cyber-carte-titre">Pièce exposée</p>
          <div className="cyber-niveau-visuel"><Coffre etat={etat} numero={n} /></div>
          <p className="cyber-fiche-nom">Coffre {n} · {niveau.titre}</p>
          <dl className="cyber-fiche-details">
            <div><dt>Domaine</dt><dd>{niveau.categorie}</dd></div>
            <div><dt>État</dt><dd className={ouvert ? 'est-ouvert' : undefined}>{ouvert ? 'Ouvert' : 'Scellé'}</dd></div>
            <div><dt>Essais</dt><dd>{stat.essais}</dd></div>
            <div><dt>Indices</dt><dd>{indices} sur {niveau.indices?.length ?? 0}</dd></div>
          </dl>
        </div>
        <Voyageur replique={replique.texte} humeur={replique.humeur} />
      </aside>
    </section>
  );
}
