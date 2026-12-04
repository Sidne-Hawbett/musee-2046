import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { coffreCourant, useCyber } from '../stores/cyber.js';
import Coffre, { Cadenas } from '../components/cyber/Coffre.jsx';
import Niveau from '../components/cyber/Niveau.jsx';
import Dossier from '../components/cyber/Dossier.jsx';
import '../styles/cyber.css';

// Défi AMAN Technologies : « Brèche dans l'archive ». Un pirate a scellé les souvenirs du
// Voyageur (2027 → 2046) dans trois coffres ; chaque bonne réponse en rouvre un.
export default function CyberEscape() {
  useTitre('Cyber Escape Challenge');
  const [mission, setMission] = useState(null);
  const [chargement, setChargement] = useState('chargement'); // chargement | pret | erreur
  const [affiche, setAffiche] = useState(null); // coffre montré ; null = le premier scellé
  const [alerte, setAlerte] = useState('');
  const deplacerFocus = useRef(false);
  const { jetons, dossiers, reussir, recommencer } = useCyber();

  useEffect(() => {
    let actif = true;
    fetch('/api/cyber/mission')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
      .then((m) => { if (actif) { setMission(m); setChargement('pret'); } })
      .catch(() => { if (actif) setChargement('erreur'); });
    return () => { actif = false; };
  }, []);

  const total = mission?.niveaux.length ?? 0;
  const courant = affiche ?? coffreCourant(dossiers, total);
  const ouverts = mission ? mission.niveaux.filter((v) => dossiers[v.n]).length : 0;

  // Après « Passer au coffre suivant » : le focus va au titre du nouveau coffre.
  useEffect(() => {
    if (!deplacerFocus.current) return;
    deplacerFocus.current = false;
    document.getElementById(courant > total ? 'cyber-fin' : `titre-coffre-${courant}`)?.focus();
  }, [courant, total]);

  const passer = () => {
    deplacerFocus.current = true;
    setAffiche(coffreCourant(useCyber.getState().dossiers, total));
  };

  function reprendre() {
    recommencer();
    setAlerte('');
    deplacerFocus.current = true;
    setAffiche(null);
  }

  // Jeton refusé (serveur redémarré, jeton expiré ou modifié) : la mission reprend au début.
  function brecheFermee() {
    recommencer();
    setAffiche(null);
    setAlerte('La brèche s\'est refermée : le serveur ne reconnaît plus vos clés (elles ont expiré ou le musée a redémarré). Reprenez au coffre 1 : vous connaissez déjà le chemin.');
  }

  const niveau = mission?.niveaux.find((v) => v.n === courant);
  const fin = total > 0 && courant > total ? dossiers[total]?.fin : null;

  return (
    <div className="cyber">
      <header className="cyber-entete">
        <div className="conteneur">
          <p className="surtitre">Défi AMAN Technologies · Cyber Escape Challenge</p>
          <h1>{mission?.titre ?? 'Brèche dans l\'archive'}</h1>
          {mission && (
            <blockquote className="cyber-intro">
              <p>{mission.intro}</p>
              <footer>Le Voyageur</footer>
            </blockquote>
          )}
          {mission && (
            <div className="cyber-bilan">
              <p className="cyber-compte"><strong>{ouverts}</strong> coffre{ouverts > 1 ? 's' : ''} ouvert{ouverts > 1 ? 's' : ''} sur {total}</p>
              <ol className="cyber-progression" aria-label="Progression de la mission">
                {mission.niveaux.map((v) => {
                  const ouvert = Boolean(dossiers[v.n]);
                  const enCours = v.n === courant;
                  return (
                    <li key={v.n} className={`${ouvert ? 'est-ouvert' : ''}${enCours ? ' est-courant' : ''}`} aria-current={enCours ? 'step' : undefined}>
                      <Cadenas ouvert={ouvert} />
                      <span>
                        <span className="cyber-progression-n">Coffre {v.n}</span>
                        <span className="cyber-progression-cat">{v.categorie}</span>
                      </span>
                      <span className="visuellement-cache">{ouvert ? ' : ouvert' : enCours ? ' : en cours' : ' : scellé'}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      </header>

      <div className="conteneur page cyber-corps">
        {alerte && <p className="cyber-alerte" role="alert">{alerte}</p>}

        {chargement === 'chargement' && <p role="status">Le Voyageur cherche ses archives…</p>}
        {chargement === 'erreur' && (
          <p role="alert" className="cyber-alerte">Les archives sont injoignables pour l'instant. Rechargez la page dans un moment.</p>
        )}

        {niveau && (
          <Niveau
            key={niveau.n}
            niveau={niveau}
            total={total}
            jetonPrecedent={jetons[niveau.n - 1]}
            onReussite={(n, jeton, dossier) => { setAffiche(n); reussir(n, jeton, dossier); }}
            onBrecheFermee={brecheFermee}
            onSuivant={passer}
          />
        )}

        {mission && courant > total && (
          <section className="cyber-niveau cyber-fin" aria-labelledby="cyber-fin">
            <div className="cyber-niveau-visuel"><Coffre etat="ouvert" /></div>
            <div className="cyber-niveau-texte">
              <p className="surtitre">Mission accomplie</p>
              <h2 id="cyber-fin" tabIndex={-1}>Mémoire restaurée</h2>
              {fin && (
                <blockquote className="cyber-souvenir cyber-souvenir-final">
                  <p>{fin}</p>
                  <footer>Le Voyageur, de retour de 2046</footer>
                </blockquote>
              )}
              <div className="actions">
                <Link to="/frise" className="bouton bouton-principal">Parcourir 2027 → 2046 dans la collection</Link>
                <button type="button" className="bouton" onClick={reprendre}>Recommencer la mission</button>
              </div>
            </div>
          </section>
        )}

        {mission && (
          <section className="cyber-archives" aria-labelledby="titre-archives">
            <h2 id="titre-archives">Archives restaurées</h2>
            {ouverts === 0 ? (
              <p className="discret">Aucun coffre ouvert pour l'instant. Chaque dossier rouvert apparaîtra ici, avec les œuvres qu'il gardait.</p>
            ) : (
              mission.niveaux.filter((v) => dossiers[v.n]).map((v) => <Dossier key={v.n} n={v.n} dossier={dossiers[v.n]} />)
            )}
          </section>
        )}

        <details className="cyber-coulisses">
          <summary>Dans les coulisses : comment les coffres sont protégés</summary>
          <ul>
            <li><strong>Aucune réponse dans le site.</strong> Ni le code de cette page ni le serveur ne contiennent les réponses, pas même sous forme de hash.</li>
            <li><strong>La réponse est la clé.</strong> Le serveur en dérive une clé (PBKDF2-SHA256, 600 000 itérations) et tente d'ouvrir le dossier chiffré en AES-256-GCM. Une mauvaise réponse donne une mauvaise clé : le déchiffrement échoue.</li>
            <li><strong>Pas de raccourci.</strong> Chaque coffre ouvert donne un jeton signé (HMAC-SHA256) ; le coffre suivant l'exige. Impossible de sauter une étape.</li>
            <li><strong>Pas d'acharnement.</strong> Dix essais par minute au plus. Votre réponse n'est ni stockée ni journalisée ; seule votre progression reste dans ce navigateur.</li>
            <li><strong>Des failles simulées.</strong> La photo bavarde et le journal d'accès sont des fichiers de jeu : le musée lui-même n'a pas ces failles.</li>
          </ul>
          {ouverts > 0 && courant <= total && (
            <button type="button" className="lien-bouton" onClick={reprendre}>Effacer ma progression et recommencer</button>
          )}
        </details>
      </div>
    </div>
  );
}
