import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { anneeTexte } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import { changerReglage, useReglages } from '../../stores/reglages.js';
import { useInterface } from '../../stores/interface.js';
import { useParole, paroleDisponible } from '../../hooks/useParole.js';
import { useCalme } from '../../hooks/useCalme.js';
import { segmentsOeuvre } from '../../utils/lecture.js';
import { altSansPhoto, usePhoto } from '../../utils/photo.js';
import Icone from '../Icone.jsx';
import Logo from '../Logo.jsx';
import { MenuPrincipal, NavPrincipale } from '../Entete.jsx';
import Scene from './Scene.jsx';
import Tiroir from './Tiroir.jsx';
import PanneauSalles from './PanneauSalles.jsx';
import CadranTemps from '../CadranTemps.jsx';
import CreditFond from '../CreditFond.jsx';
import { dansEpoque, quitterVisite, regarder, useEpoque } from '../../stores/epoque.js';
import { useMusee } from '../../stores/musee.js';
import AvisCadran from './AvisCadran.jsx';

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
      <span className="visuellement-cache">{etiquette} : </span>
      <p ref={contenu}>{texte}</p>
      {coupe && (
        <button type="button" className="hud-texte legende-suite" aria-haspopup="dialog" onClick={onSuite}>
          Lire la suite
        </button>
      )}
    </div>
  );
}

// Hauteur d'un bandeau de l'interface : la scène se dimensionne dans la place qui reste.
function useHauteur(initiale) {
  const element = useRef(null);
  const [hauteur, setHauteur] = useState(initiale);
  useLayoutEffect(() => {
    const mesurer = () => setHauteur(element.current.offsetHeight);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(element.current);
    return () => observateur.disconnect();
  }, []);
  return [element, hauteur];
}

/*
 * Interface de la visite immersive, commune à la visite libre et à la visite guidée.
 * index : 0 = entrée de la salle, puis 1 à n pour les œuvres.
 */
export default function VisiteImmersive({
  salle, oeuvres, index, surtitreBarre, commentaire = null,
  onPrecedent, onSuivant, onChoisir, interactive = () => true, libelleSuivant = 'Suivant',
}) {
  const narrateur = useReglages((s) => s.r.narrateur);
  const facileALire = useReglages((s) => s.r.facileALire);
  const legendes = useReglages((s) => s.r.legendes);
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);
  const reglagesOuverts = useInterface((s) => s.reglagesOuverts);
  const { pathname } = useLocation();
  const [zoom, setZoom] = useState(1);
  const [tiroir, setTiroir] = useState(false);
  const [menu, setMenu] = useState(false);
  const [restauree, setRestauree] = useState(null);
  const [haut, hauteurHaut] = useHauteur(56);
  const [bas, hauteurBas] = useHauteur(120);
  const ecran = usePleinEcran();
  const calme = useCalme(menu || tiroir || reglagesOuverts);

  const oeuvre = index > 0 ? oeuvres[index - 1] : null;
  const photo = usePhoto(oeuvre);
  // Le cadran, l'ambiance et les couleurs suivent l'œuvre regardée.
  const [introuvable, setIntrouvable] = useState(null); // réglage sans œuvre dans la salle
  const suivreOeuvre = () => {
    setIntrouvable(null);
    regarder(oeuvre, oeuvres);
  };
  useEffect(suivreOeuvre, [oeuvre?.id, salle.id]);
  useEffect(() => quitterVisite, []);

  // Un réglage sur le cadran mène à la première œuvre de cette année (ou de cette époque) dans
  // la salle ; s'il n'y en a pas, le cadran le dit et indique où aller.
  const demande = useEpoque((s) => s.demande);
  const demandeVue = useRef(demande?.n);
  useEffect(() => {
    if (!demande || demande.n === demandeVue.current) return;
    demandeVue.current = demande.n;
    const epoque = useMusee.getState().epoques.find((e) => e.id === demande.epoque);
    const convient = (o) => (demande.parEpoque || epoque.debut == null ? dansEpoque(o, epoque) : o.annee === demande.annee);
    const cible = oeuvres.findIndex((o, i) => convient(o) && interactive(i + 1)) + 1;
    if (!cible) setIntrouvable({ epoque, convient, annee: demande.annee, parEpoque: demande.parEpoque });
    else if (cible === index) suivreOeuvre();
    else {
      setIntrouvable(null);
      onChoisir(cible);
    }
  }, [demande]);

  // Regarder une œuvre restaure le souvenir.
  useEffect(() => {
    if (!oeuvre) return;
    const memoire = useMemoire.getState();
    if (memoire.visitees.has(oeuvre.id)) return;
    setRestauree(oeuvre.id);
    memoire.visiter(oeuvre.id);
  }, [oeuvre]);

  // Se déplacer referme la liste des salles.
  useEffect(() => setMenu(false), [pathname]);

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
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [onPrecedent, onSuivant]);

  const segments = oeuvre
    ? [...(commentaire ? [commentaire] : []), ...segmentsOeuvre(oeuvre, { narrateur: narrateur && !commentaire, facileALire })]
    : [`${salle.nom}. ${salle.sousTitre}.`, salle.description];
  const parole = useParole(segments);

  let legende;
  if (commentaire) legende = { etiquette: 'Le guide dit', texte: commentaire };
  else if (oeuvre?.narration) legende = { etiquette: 'Le souvenir du Voyageur', texte: oeuvre.narration };
  else if (oeuvre) legende = { etiquette: 'Description', texte: photo?.alt ?? altSansPhoto(oeuvre) };
  else legende = { etiquette: 'Entrée de la salle', texte: salle.description };

  const titre = oeuvre ? oeuvre.titre : 'Entrée de la salle';
  const repere = oeuvre ? `${anneeTexte(oeuvre)} · ${surtitreBarre}` : `${oeuvres.length} œuvres`;
  const annonce = oeuvre
    ? `Œuvre ${index} sur ${oeuvres.length} : ${oeuvre.titre}, ${anneeTexte(oeuvre)}`
    : `Entrée de la salle ${salle.nom}`;

  return (
    <div
      className={`visite${calme ? ' visite-calme' : ''}`}
      style={{ '--hud-haut': `${hauteurHaut}px`, '--hud-bas': `${hauteurBas}px` }}
    >
      <h1 className="visuellement-cache">Visite immersive : {salle.nom}</h1>
      <p className="visuellement-cache" role="status">{annonce}</p>

      <header ref={haut} className="hud-haut" data-hud>
        <Link to="/" className="hud-marque" aria-label="Musée 2046, accueil"><Logo /></Link>
        <span className="hud-lieu">{salle.nom}</span>
        {/* Les autres pages du musée restent à portée pendant la visite. */}
        <NavPrincipale />
        <button type="button" className="hud-texte hud-salles" aria-haspopup="dialog" onClick={() => setMenu(true)}>
          Changer de salle
        </button>
        <MenuPrincipal />
        {/* Même bouton que sur les autres pages ; sur petit écran, seule la flèche reste visible. */}
        <Link to="/" className="bouton-retour hud-retour" title="Retour à l'accueil">
          <Icone nom="gauche" taille={20} />
          <span className="hud-retour-texte">Retour à l'accueil</span>
        </Link>
      </header>

      <Scene
        salle={salle}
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

      <div className="hud-bas" ref={bas}>
        {legendes && <Legende etiquette={legende.etiquette} texte={legende.texte} onSuite={() => setTiroir(true)} />}
        <div className="hud-cadran" data-hud>
          <CadranTemps
            avis={introuvable && <AvisCadran {...introuvable} salle={salle} oeuvresSalle={oeuvres} />}
            onRepli={() => introuvable && suivreOeuvre()}
          />
        </div>
        <div className="hud-barre" data-hud>
          <div className="hud-titre">
            <p>{titre}</p>
            <span>{repere}</span>
            {index === 0 && <CreditFond salle={salle} variante="visite" />}
          </div>
          <nav className="hud-fleches" aria-label="Déplacement dans la visite">
            <button type="button" className="hud-icone" aria-label="Précédent" title="Précédent" aria-disabled={!onPrecedent} onClick={() => onPrecedent?.()}>
              <Icone nom="gauche" taille={32} />
            </button>
            <button type="button" className="hud-icone" aria-label={libelleSuivant} title={libelleSuivant} onClick={() => onSuivant?.()}>
              <Icone nom="droite" taille={32} />
            </button>
          </nav>
          <div className="hud-outils" role="group" aria-label="Outils de visite">
            <button type="button" className="hud-texte" aria-haspopup="dialog" title="Touche F" onClick={() => setTiroir(true)}>Fiche</button>
            <button type="button" className="hud-texte" aria-pressed={legendes} onClick={() => changerReglage('legendes', !legendes)}>Sous-titres</button>
            {paroleDisponible && (
              <button type="button" className="hud-texte" onClick={parole.etat === 'arret' ? parole.lire : parole.arreter}>
                {parole.etat === 'arret' ? 'Écouter' : 'Arrêter'}
              </button>
            )}
            <button type="button" className="hud-texte" aria-haspopup="dialog" onClick={ouvrirReglages}>Réglages</button>
            <div className="zoom" role="group" aria-label="Zoom">
              <button type="button" className="hud-icone" aria-label="Dézoomer" aria-disabled={zoom <= ZOOM_MIN} onClick={() => zoomer(-1)}>
                <Icone nom="moins" />
              </button>
              <button type="button" className="hud-icone" aria-label="Zoomer" aria-disabled={zoom >= ZOOM_MAX} onClick={() => zoomer(1)}>
                <Icone nom="plus" />
              </button>
              <span className="visuellement-cache" role="status">Zoom {Math.round(zoom * 100)} %</span>
            </div>
            {ecran.disponible && (
              <button
                type="button"
                className="hud-icone"
                aria-label={ecran.plein ? 'Quitter le plein écran' : 'Plein écran'}
                title={ecran.plein ? 'Quitter le plein écran' : 'Plein écran'}
                onClick={ecran.basculer}
              >
                <Icone nom={ecran.plein ? 'quitterEcran' : 'pleinEcran'} />
              </button>
            )}
          </div>
        </div>
      </div>

      <PanneauSalles
        ouvert={menu}
        onFermer={() => setMenu(false)}
        salle={salle}
        oeuvres={oeuvres}
        index={index}
        interactive={interactive}
        onChoisir={onChoisir}
      />

      <Tiroir ouvert={tiroir} onFermer={() => setTiroir(false)} oeuvre={oeuvre} salle={salle} commentaire={commentaire ?? ''} />
    </div>
  );
}
