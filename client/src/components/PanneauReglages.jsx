import { useEffect, useRef } from 'react';
import {
  changerReglage, contrasteEffectif, effacementActif, mouvementReduitEffectif, parallaxeActive,
  reinitialiserReglages, useReglages,
} from '../stores/reglages.js';
import { useMemoire } from '../stores/memoire.js';
import { useInterface } from '../stores/interface.js';
import { useClavier } from '../hooks/useClavier.js';
import Icone from './Icone.jsx';

const TAILLES = [100, 125, 150, 175];
const THEMES = [
  { v: 'auto', t: 'Par défaut (clair, couleur de l\'époque)' },
  { v: 'clair', t: 'Clair' },
  { v: 'sombre', t: 'Sombre' },
  { v: 'contraste', t: 'Contraste élevé' },
];

function Case({ cle, children }) {
  const valeur = useReglages((s) => s.r[cle]);
  return (
    <label className="option">
      <input type="checkbox" checked={valeur} onChange={(e) => changerReglage(cle, e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export default function PanneauReglages() {
  const ouvert = useInterface((s) => s.reglagesOuverts);
  const fermer = useInterface((s) => s.fermerReglages);
  const etat = useReglages();
  const clavier = useClavier();
  const { r } = etat;
  const dialogue = useRef(null);
  const declencheur = useRef(null);

  useEffect(() => {
    const d = dialogue.current;
    if (ouvert && !d.open) {
      declencheur.current = document.activeElement;
      d.showModal();
    } else if (!ouvert && d.open) {
      d.close();
    }
  }, [ouvert]);

  function surFermeture() {
    fermer();
    declencheur.current?.focus?.();
  }

  function oublierVisite() {
    if (window.confirm('Effacer votre progression ? Toutes les œuvres repasseront en sépia.')) {
      useMemoire.getState().reinitialiser();
    }
  }

  return (
    <dialog
      ref={dialogue}
      className="dialogue dialogue-reglages"
      aria-labelledby="titre-reglages"
      onClose={surFermeture}
      onClick={(e) => e.target === dialogue.current && fermer()}
    >
      <div className="dialogue-interieur">
        <div className="dialogue-entete">
          <h2 id="titre-reglages">Réglages d'accessibilité</h2>
          <button type="button" className="bouton bouton-petit" onClick={fermer}>
            Fermer <Icone nom="fermer" taille={16} />
          </button>
        </div>
        <p className="discret">Vos choix sont enregistrés sur cet appareil uniquement.</p>

        <fieldset>
          <legend>Taille du texte</legend>
          <div className="segments">
            {TAILLES.map((t) => (
              <label key={t} className="segment">
                <input type="radio" name="taille" checked={r.taille === t} onChange={() => changerReglage('taille', t)} />
                <span>{t} %</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Couleurs</legend>
          {THEMES.map((t) => (
            <label key={t.v} className="option">
              <input type="radio" name="theme" checked={r.theme === t.v} onChange={() => changerReglage('theme', t.v)} />
              <span>{t.t}</span>
            </label>
          ))}
          <p className="discret">
            Par défaut, la couleur d'accent suit l'époque choisie sur le cadran du temps, et le
            contraste renforcé demandé par votre appareil est respecté. Les autres choix
            l'emportent sur l'époque.
          </p>
        </fieldset>

        <fieldset>
          <legend>Lecture</legend>
          <Case cle="policeLisible">Police plus lisible (adaptée à la dyslexie)</Case>
          <Case cle="interligne">Espacer les lignes</Case>
          <Case cle="facileALire">Mode « facile à lire » : phrases courtes, mots simples</Case>
          <Case cle="legendes">Sous-titres dans la visite immersive</Case>
          <label className="option">
            <input
              type="checkbox"
              checked={r.commandesVisibles ?? clavier}
              onChange={(e) => changerReglage('commandesVisibles', e.target.checked)}
            />
            <span>Garder les commandes visibles dans la visite (coché d'office au clavier ; conseillé avec un lecteur d'écran)</span>
          </label>
        </fieldset>

        <fieldset>
          <legend>Voix</legend>
          <Case cle="narrateur">Voix du Voyageur : un court souvenir raconté avant chaque fiche (sinon, lecture simple)</Case>
        </fieldset>

        <fieldset>
          <legend>Animations et effets</legend>
          <Case cle="ambiance">Ambiance des époques : photos teintées, cadres, décors et carte d'entrée</Case>
          {r.ambiance && contrasteEffectif(etat) && (
            <p className="discret">L'ambiance est coupée en contraste élevé.</p>
          )}
          <Case cle="couloir3d">Effet de profondeur (parallaxe) dans les galeries</Case>
          {r.couloir3d && !parallaxeActive(etat) && (
            <p className="discret">
              L'effet de profondeur est automatiquement coupé en contraste élevé ou quand les animations sont réduites.
            </p>
          )}
          <Case cle="transitionEpoque">Voyage dans le temps au changement d'époque (zoom de la photo, années qui défilent)</Case>
          <Case cle="fondAnime">Photo d'accueil en mouvement lent</Case>
          <Case cle="anneesGeantes">Années géantes sur la photo d'accueil</Case>
          <Case cle="demarrageAnime">Écran de démarrage animé</Case>
          {(mouvementReduitEffectif(etat) || contrasteEffectif(etat)) && (
            <p className="discret">Ces quatre effets sont coupés en contraste élevé ou quand les animations sont réduites.</p>
          )}
          <Case cle="mouvementReduit">Réduire les animations</Case>
          {etat.systemeMouvementReduit && (
            <p className="discret">Votre appareil demande déjà moins d'animations : nous le respectons.</p>
          )}
          <Case cle="effacement">Effet « souvenirs qui s'effacent » (œuvres en sépia tant qu'elles ne sont pas visitées)</Case>
          {r.effacement && !effacementActif(etat) && (
            <p className="discret">
              L'effet est automatiquement coupé en contraste élevé ou quand les animations sont réduites.
            </p>
          )}
        </fieldset>

        <div className="actions dialogue-actions">
          <button type="button" className="bouton" onClick={reinitialiserReglages}>Réglages par défaut</button>
          <button type="button" className="bouton" onClick={oublierVisite}>Recommencer la visite</button>
          <button type="button" className="bouton bouton-principal" onClick={fermer}>Valider</button>
        </div>
      </div>
    </dialog>
  );
}
