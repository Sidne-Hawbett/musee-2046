import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMusee, anneeTexte } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import { changerReglage, useReglages } from '../../stores/reglages.js';
import { useInterface } from '../../stores/interface.js';
import { useParole, paroleDisponible } from '../../hooks/useParole.js';
import { segmentsOeuvre } from '../../utils/lecture.js';
import { altSansPhoto, usePhoto } from '../../utils/photo.js';
import Icone from '../Icone.jsx';
import Scene from './Scene.jsx';
import Tiroir from './Tiroir.jsx';
import CadranTemps from '../CadranTemps.jsx';
import CreditFond from '../CreditFond.jsx';

const ZOOM_MIN = 0.8;
const ZOOM_MAX = 1.6;
const PAS_ZOOM = 0.2;

function usePleinEcran() {
  const [plein, setPlein] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const suivre = () => setPlein(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', suivre);
    return () => {
      document.removeEventListener('fullscreenchange', suivre);
      // En quittant la visite, on rend aussi l'écran.
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  const basculer = () => {
    const demande = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    demande.catch(() => {});
  };
  return { disponible: document.fullscreenEnabled, plein, basculer };
}

function Outil({ icone, libelle, ...reste }) {
  return (
    <button type="button" className="rond rond-outil" aria-label={libelle} data-libelle={libelle} {...reste}>
      <Icone nom={icone} />
    </button>
  );
}

// Sous-titres : deux lignes au plus ; « lire la suite » ouvre la fiche quand le texte dépasse.
function Legende({ etiquette, texte, onSuite }) {
  const contenu = useRef(null);
  const [coupe, setCoupe] = useState(false);
  useLayoutEffect(() => {
    const element = contenu.current;
    const mesurer = () => setCoupe(element.scrollHeight > element.clientHeight + 1);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [texte]);

  return (
    <div className="legende" role="region" aria-label="Texte des sous-titres">
      <span className="surtitre">{etiquette}</span>
      <p ref={contenu}>{texte}</p>
      {coupe && (
        <button type="button" className="legende-suite" aria-haspopup="dialog" onClick={onSuite}>
          Lire la suite
        </button>
      )}
    </div>
  );
}

// Le panneau des salles n'est déplié d'office que sur un grand écran.
const GRAND_ECRAN = '(min-width: 1100px) and (min-height: 900px)';
function useGrandEcran() {
  const [grand, setGrand] = useState(() => window.matchMedia(GRAND_ECRAN).matches);
  useEffect(() => {
    const requete = window.matchMedia(GRAND_ECRAN);
    const suivre = () => setGrand(requete.matches);
    requete.addEventListener('change', suivre);
    return () => requete.removeEventListener('change', suivre);
  }, []);
  return grand;
}

/*
 * Interface de la visite immersive, commune à la visite libre et à la visite guidée.
 * index : 0 = entrée de la salle, puis 1 à n pour les œuvres.
 */
export default function VisiteImmersive({
  salle, oeuvres, index, surtitreBarre, commentaire = null,
  onPrecedent, onSuivant, onChoisir, interactive = () => true, libelleSuivant = 'Suivant',
}) {
  const salles = useMusee((s) => s.salles);
  const narrateur = useReglages((s) => s.r.narrateur);
  const facileALire = useReglages((s) => s.r.facileALire);
  const sousTitres = useReglages((s) => s.r.sousTitres);
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);
  const { pathname } = useLocation();
  const [zoom, setZoom] = useState(1);
  const [tiroir, setTiroir] = useState(false);
  const grandEcran = useGrandEcran();
  const [choixMenu, setMenu] = useState(null); // null : selon la taille de l'écran
  const menu = choixMenu ?? grandEcran;
  const [restauree, setRestauree] = useState(null);
  const [hauteurBas, setHauteurBas] = useState(220);
  const bas = useRef(null);
  const boutonMenu = useRef(null);
  const ecran = usePleinEcran();

  const oeuvre = index > 0 ? oeuvres[index - 1] : null;
  const photo = usePhoto(oeuvre);
  const numeroSalle = salles.findIndex((s) => s.id === salle.id) + 1;

  // Regarder une œuvre restaure le souvenir.
  useEffect(() => {
    if (!oeuvre) return;
    const memoire = useMemoire.getState();
    if (memoire.visitees.has(oeuvre.id)) return;
    setRestauree(oeuvre.id);
    memoire.visiter(oeuvre.id);
  }, [oeuvre]);

  // Sur un écran réduit, se déplacer referme le panneau.
  useEffect(() => {
    if (!grandEcran) setMenu(null);
  }, [pathname, grandEcran]);

  // La scène se dimensionne d'après la place laissée par le bandeau du bas.
  useLayoutEffect(() => {
    const mesurer = () => setHauteurBas(bas.current.offsetHeight);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(bas.current);
    return () => observateur.disconnect();
  }, []);

  const zoomer = (sens) =>
    setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round((z + sens * PAS_ZOOM) * 10) / 10)));

  // Raccourcis clavier : ← → + − F, Échap referme.
  useEffect(() => {
    function touche(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') onSuivant?.();
      else if (e.key === 'ArrowLeft') onPrecedent?.();
      else if (e.key === '+' || e.key === '=') zoomer(1);
      else if (e.key === '-') zoomer(-1);
      else if (e.key.toLowerCase() === 'f') setTiroir(true);
      else if (e.key === 'Escape' && menu) {
        setMenu(false);
        boutonMenu.current?.focus();
      } else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [onPrecedent, onSuivant, menu]);

  const segments = oeuvre
    ? [...(commentaire ? [commentaire] : []), ...segmentsOeuvre(oeuvre, { narrateur: narrateur && !commentaire, facileALire })]
    : [`${salle.nom}. ${salle.sousTitre}.`, salle.description];
  const parole = useParole(segments);

  let legende;
  if (commentaire) legende = { etiquette: 'Le guide dit', texte: commentaire };
  else if (oeuvre?.narration) legende = { etiquette: 'Le souvenir du Voyageur', texte: oeuvre.narration };
  else if (oeuvre) legende = { etiquette: 'Description', texte: photo?.alt ?? altSansPhoto(oeuvre) };
  else legende = { etiquette: 'Entrée de la salle', texte: salle.description };

  const titreBarre = oeuvre ? oeuvre.titre : salle.sousTitre;
  const annonce = oeuvre
    ? `Œuvre ${index} sur ${oeuvres.length} : ${oeuvre.titre}, ${anneeTexte(oeuvre)}`
    : `Entrée de la salle ${salle.nom}`;

  return (
    <div className="visite" style={{ '--salle': salle.couleur, '--hud-bas': `${hauteurBas + 16}px` }}>
      <h1 className="visuellement-cache">Visite immersive : {salle.nom}</h1>
      <p className="visuellement-cache" role="status">{annonce}</p>

      <div className={`hud-menu${menu ? ' hud-menu-ouvert' : ''}`}>
        <button
          ref={boutonMenu}
          type="button"
          className="hud-menu-bouton"
          aria-expanded={menu}
          aria-controls="menu-salles"
          onClick={() => setMenu(!menu)}
        >
          <Icone nom="menu" taille={18} /> Salles
        </button>
        <div id="menu-salles" className="hud-carte">
          <Link to="/" className="hud-logo">
            <span className="logo-nom">Musée 2046</span>
            <span className="logo-devise">Les réussites de l'Humanité</span>
          </Link>
          <nav aria-label="Salles de la visite">
            <ul className="liste-nue">
              {salles.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/visite/${s.id}`}
                    replace
                    className="hud-salle"
                    aria-current={s.id === salle.id ? 'true' : undefined}
                    onClick={() => !grandEcran && setMenu(false)}
                  >
                    {s.nom}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link to={`/salles/${salle.id}`} className="hud-texte">
            <Icone nom="fiche" taille={16} /> Version texte de la salle
          </Link>
        </div>
      </div>

      <Scene
        salle={salle}
        numeroSalle={numeroSalle}
        oeuvres={oeuvres}
        index={index}
        zoom={zoom}
        restauree={restauree}
        interactive={interactive}
        onChoisir={onChoisir}
        onOuvrir={() => setTiroir(true)}
        onPrecedent={onPrecedent}
        onSuivant={onSuivant}
      />

      <div className="hud-outils" role="group" aria-label="Outils de visite">
        {ecran.disponible && (
          <Outil
            icone={ecran.plein ? 'quitterEcran' : 'pleinEcran'}
            libelle={ecran.plein ? 'Quitter le plein écran' : 'Plein écran'}
            onClick={ecran.basculer}
          />
        )}
        <div className="hud-outils-colonne">
          <Outil
            icone="sousTitres"
            libelle="Sous-titres"
            aria-pressed={sousTitres}
            onClick={() => changerReglage('sousTitres', !sousTitres)}
          />
          {paroleDisponible && (
            <Outil
              icone={parole.etat === 'arret' ? 'audio' : 'stop'}
              libelle={parole.etat === 'arret' ? 'Écouter' : 'Arrêter la lecture'}
              onClick={parole.etat === 'arret' ? parole.lire : parole.arreter}
            />
          )}
          <Outil icone="fiche" libelle="Fiche (touche F)" aria-haspopup="dialog" onClick={() => setTiroir(true)} />
          <Outil icone="reglages" libelle="Réglages" aria-haspopup="dialog" onClick={ouvrirReglages} />
        </div>
      </div>

      {index === 0 && <CreditFond salle={salle} variante="visite" />}

      <div className="hud-bas" ref={bas}>
        {sousTitres && <Legende etiquette={legende.etiquette} texte={legende.texte} onSuite={() => setTiroir(true)} />}
        <div className="hud-rangee">
          <div className="hud-barre">
            <span className="monogramme" aria-hidden="true">M<small>2046</small></span>
            <div className="barre-titre">
              <span className="surtitre">{surtitreBarre}</span>
              <p>{titreBarre}</p>
            </div>
            <div className="zoom" role="group" aria-label="Zoom">
              <button type="button" aria-label="Dézoomer" aria-disabled={zoom <= ZOOM_MIN} onClick={() => zoomer(-1)}>
                <Icone nom="moins" />
              </button>
              <button type="button" aria-label="Zoomer" aria-disabled={zoom >= ZOOM_MAX} onClick={() => zoomer(1)}>
                <Icone nom="plus" />
              </button>
              <span className="visuellement-cache" role="status">Zoom {Math.round(zoom * 100)} %</span>
            </div>
          </div>
          <CadranTemps variante="visite" />
          <nav className="hud-ronds" aria-label="Déplacement dans la visite">
            <Link to="/" className="rond rond-fermer" aria-label="Quitter la visite" data-libelle="Quitter la visite">
              <Icone nom="fermer" taille={22} />
            </Link>
            <button
              type="button"
              className="rond rond-nav"
              aria-label="Précédent"
              data-libelle="Précédent"
              aria-disabled={!onPrecedent}
              onClick={() => onPrecedent?.()}
            >
              <Icone nom="gauche" taille={24} />
            </button>
            <button
              type="button"
              className="rond rond-nav"
              aria-label={libelleSuivant}
              data-libelle={libelleSuivant}
              onClick={() => onSuivant?.()}
            >
              <Icone nom="droite" taille={24} />
            </button>
          </nav>
        </div>
      </div>

      <Tiroir ouvert={tiroir} onFermer={() => setTiroir(false)} oeuvre={oeuvre} salle={salle} commentaire={commentaire ?? ''} />
    </div>
  );
}
