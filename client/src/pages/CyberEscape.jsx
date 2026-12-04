import { useEffect, useRef, useState } from 'react';
import { useTitre } from '../hooks/useTitre.js';
import { coffreCourant, useCyber } from '../stores/cyber.js';
import { Cadenas } from '../components/cyber/Coffre.jsx';
import Niveau from '../components/cyber/Niveau.jsx';
import Dossier from '../components/cyber/Dossier.jsx';
import Rapport from '../components/cyber/Rapport.jsx';
import Carrousel from '../components/cyber/Carrousel.jsx';
import '../styles/cyber.css';

// Défi AMAN Technologies : « Brèche dans l'archive ». Un pirate a scellé les souvenirs du
// Voyageur (2027 → 2046) dans quatre coffres ; chaque bonne réponse en rouvre un.
export default function CyberEscape() {
  useTitre('Cyber Escape Challenge');
  const [mission, setMission] = useState(null);
  const [chargement, setChargement] = useState('chargement'); // chargement | pret | erreur
  const [affiche, setAffiche] = useState(null); // coffre montré ; null = le premier scellé
  const [alerte, setAlerte] = useState('');
  const deplacerFocus = useRef(false);
  const { jetons, dossiers, stats, reussir, recommencer } = useCyber();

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

  return (
    <div className="cyber">
      <header className="cyber-entete">
        <div className="conteneur">
          <p className="cyber-surtitre">
            <span>Défi AMAN Technologies</span>
            <span className="cyber-surtitre-trait" aria-hidden="true" />
            <span>Cyber Escape Challenge</span>
          </p>
          <h1>{mission?.titre ?? 'Brèche dans l\'archive'}</h1>
          {mission && (
            <blockquote className="cyber-intro">
              <p>{mission.intro}</p>
              <footer>Le Voyageur</footer>
            </blockquote>
          )}
        </div>
        {mission && (
          <>
            <Carrousel niveaux={mission.niveaux} dossiers={dossiers} courant={courant} />
            <div className="conteneur">
              <div className="cyber-dock">
                <Cadenas ouvert={ouverts === total} />
                <p className="cyber-compte">
                  <strong>{ouverts}</strong> coffre{ouverts > 1 ? 's' : ''} ouvert{ouverts > 1 ? 's' : ''} sur {total}
                </p>
                <span className="cyber-dock-jauge" aria-hidden="true"><span style={{ width: `${(ouverts / total) * 100}%` }} /></span>
                <a href={courant > total ? '#cyber-fin' : `#titre-coffre-${courant}`} className="cyber-dock-lien">
                  {courant > total ? 'Lire le rapport' : ouverts ? 'Reprendre l\'enquête' : 'Commencer l\'enquête'}
                </a>
              </div>
            </div>
          </>
        )}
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
          <Rapport mission={mission} dossiers={dossiers} stats={stats} onRecommencer={reprendre} />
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
            <li><strong>Pas de raccourci.</strong> Chaque coffre ouvert donne un jeton signé (HMAC-SHA256, comparé à temps constant) ; le coffre suivant l'exige. Le jeton est lié à la version des archives et expire au bout d'une semaine.</li>
            <li><strong>Pas d'acharnement.</strong> Dix essais par minute au plus, et quatre calculs de clé en même temps au maximum : le serveur ne peut pas être noyé sous les essais.</li>
            <li><strong>Des entrées sous contrôle.</strong> Requête de 1 ko au plus, réponse de 100 caractères au plus, sans caractère de contrôle, et aucun champ inattendu.</li>
            <li><strong>Rien de vous.</strong> Votre réponse n'est ni stockée ni journalisée. Seuls votre progression et vos statistiques restent dans ce navigateur. Les outils d'analyse tournent ici, sans rien envoyer.</li>
            <li><strong>Une politique de sécurité stricte.</strong> Le site ne charge que ses propres scripts et images (CSP « self ») : un script injecté ne pourrait pas lire votre progression.</li>
            <li><strong>Des failles simulées.</strong> La photo bavarde, le faux courriel et le journal d'accès sont des fichiers de jeu, avec des domaines et des adresses réservés à la documentation : le musée lui-même n'a pas ces failles.</li>
          </ul>
          {ouverts > 0 && courant <= total && (
            <button type="button" className="lien-bouton" onClick={reprendre}>Effacer ma progression et recommencer</button>
          )}
        </details>
        <p className="cyber-credit">
          Photo de fond : traînées de lumière dorée, par A S M Jobaer, licence CC BY-SA 4.0,{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Long-exposure_golden_light_trails_and_motion_blur_at_night,_Bangladesh.jpg">source sur Wikimedia Commons</a>.
        </p>
      </div>
    </div>
  );
}
