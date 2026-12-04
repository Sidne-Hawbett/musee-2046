import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import Planche from './Planche.jsx';
import Icone from './Icone.jsx';

const PREMIERE = 2006;
const DERNIERE = 2046;
const VITESSE = 38; // pixels par seconde
const COURBE = 38; // rotation maximale des cartes au bord, en degrés

// Une année : l'image de sa première œuvre (photo, ou planche si la photo manque), l'année, le titre.
function Carte({ annee, oeuvre, copie }) {
  const visitee = useEstVisitee(oeuvre?.id);
  const effacement = useReglages(effacementActif);
  return (
    <li className="galerie-item" aria-hidden={copie || undefined}>
      <Link to={`/frise#annee-${annee.annee}`} className="galerie-carte" tabIndex={copie ? -1 : undefined}>
        {oeuvre ? <Planche oeuvre={oeuvre} effacee={!visitee && effacement} decorative /> : <span className="planche" />}
        <span className="galerie-legende">
          <span className="galerie-annee">{annee.annee}</span>
          <span className="galerie-titre">{annee.titre}</span>
        </span>
      </Link>
    </li>
  );
}

/*
 * Les années 2006 → 2046 en cartes qui défilent lentement sur une courbe, comme un mur de
 * musée vu de face. On peut les attraper et les lancer (souris, doigt, molette) pour aller plus
 * vite. La galerie bouge toujours (choix de l'équipe), même en mouvement réduit ; le défilement
 * s'arrête au clavier, hors de l'écran, et avec le bouton « Pause ».
 */
export default function GalerieAnnees() {
  const annees = useMusee((s) => s.annees);
  const oeuvres = useMusee((s) => s.oeuvres);
  const [pause, setPause] = useState(false);
  const fenetre = useRef(null);
  const piste = useRef(null);
  const arret = useRef({ focus: false, cache: false });
  const decalage = useRef(0);

  const liste = annees
    .filter((a) => a.annee >= PREMIERE && a.annee <= DERNIERE)
    .map((a) => ({ annee: a, oeuvre: a.oeuvres.map((id) => oeuvres.find((o) => o.id === id)).find(Boolean) }));

  useEffect(() => {
    if (!piste.current || !fenetre.current || !liste.length) return undefined;
    const elFenetre = fenetre.current;
    const elPiste = piste.current;
    const items = [...elPiste.children];
    let mesures = null;
    const mesurer = () => {
      const premier = items[0].getBoundingClientRect();
      const second = items[1]?.getBoundingClientRect() ?? premier;
      mesures = { pas: second.left - premier.left, largeur: premier.width, demi: (second.left - premier.left) * liste.length, vue: elFenetre.clientWidth };
    };
    mesurer();

    // Place chaque carte sur la courbe selon sa position par rapport au centre.
    const poser = () => {
      const { pas, largeur, demi, vue } = mesures;
      decalage.current = ((decalage.current % demi) + demi) % demi;
      elPiste.style.transform = `translate3d(${-decalage.current}px, 0, 0)`;
      const centre = vue / 2;
      const force = Math.max(0.55, Math.min(1, vue / 1100)); // courbe plus douce sur petit écran
      items.forEach((item, i) => {
        const x = i * pas - decalage.current + largeur / 2;
        const t = Math.max(-1.4, Math.min(1.4, (x - centre) / centre));
        item.style.transform = `rotateY(${-t * COURBE * force}deg) translateZ(${t * t * 110 * force}px)`;
      });
    };

    // Élan donné à la main (glisser, balayer, molette) : il s'ajoute au défilement et s'amortit.
    let elan = 0;
    const glisse = { actif: false, x: 0, t: 0, vitesse: 0, distance: 0 };

    let precedent = performance.now();
    let image = requestAnimationFrame(function tour(maintenant) {
      const dt = Math.min(0.05, (maintenant - precedent) / 1000);
      precedent = maintenant;
      const a = arret.current;
      if (!glisse.actif) {
        decalage.current += elan * dt;
        elan *= Math.exp(-dt * 1.8);
        if (Math.abs(elan) < 4) elan = 0;
        if (!pause && !a.focus && !a.cache && !document.hidden) decalage.current += VITESSE * dt;
      }
      poser();
      image = requestAnimationFrame(tour);
    });

    const visible = new IntersectionObserver(([e]) => { arret.current.cache = !e.isIntersecting; });
    visible.observe(elFenetre);
    const redimension = new ResizeObserver(() => { mesurer(); poser(); });
    redimension.observe(elFenetre);

    // Glisser les images (souris ou doigt) : elles suivent la main, puis filent sur leur élan.
    const bouger = (e) => {
      if (!glisse.actif) return;
      const dx = e.clientX - glisse.x;
      const dt = Math.max(1, e.timeStamp - glisse.t) / 1000;
      decalage.current -= dx;
      glisse.vitesse = glisse.vitesse * 0.6 + (-dx / dt) * 0.4;
      glisse.distance += Math.abs(dx);
      glisse.x = e.clientX;
      glisse.t = e.timeStamp;
    };
    const lacher = () => {
      if (!glisse.actif) return;
      glisse.actif = false;
      elan = Math.max(-4000, Math.min(4000, glisse.vitesse));
      elFenetre.classList.remove('galerie-saisie');
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', lacher);
      window.removeEventListener('pointercancel', lacher);
    };
    const saisir = (e) => {
      if (e.button !== 0) return;
      Object.assign(glisse, { actif: true, x: e.clientX, t: e.timeStamp, vitesse: 0, distance: 0 });
      elan = 0;
      elFenetre.classList.add('galerie-saisie');
      window.addEventListener('pointermove', bouger);
      window.addEventListener('pointerup', lacher);
      window.addEventListener('pointercancel', lacher);
    };
    // Après un glissé, le relâchement n'ouvre pas l'année sous le doigt.
    const surClic = (e) => {
      if (glisse.distance > 6) { e.preventDefault(); e.stopPropagation(); }
      glisse.distance = 0;
    };
    // Molette ou pavé tactile horizontal (ou Maj + molette) : fait avancer les images.
    const surMolette = (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!d) return;
      e.preventDefault();
      decalage.current += d;
    };
    const sansGlisserImage = (e) => e.preventDefault();
    elFenetre.addEventListener('pointerdown', saisir);
    elFenetre.addEventListener('click', surClic, true);
    elFenetre.addEventListener('wheel', surMolette, { passive: false });
    elFenetre.addEventListener('dragstart', sansGlisserImage);

    // Au clavier, la carte qui reçoit le focus vient au centre et le défilement attend.
    const surFocus = (e) => {
      if (!e.target.matches(':focus-visible')) return;
      arret.current.focus = true;
      const i = items.indexOf(e.target.closest('.galerie-item'));
      if (i < 0) return;
      elan = 0;
      decalage.current = i * mesures.pas + mesures.largeur / 2 - mesures.vue / 2;
      elFenetre.scrollLeft = 0;
    };
    const surSortie = () => { arret.current.focus = false; };
    elPiste.addEventListener('focusin', surFocus);
    elPiste.addEventListener('focusout', surSortie);

    return () => {
      cancelAnimationFrame(image);
      lacher();
      visible.disconnect();
      redimension.disconnect();
      elFenetre.removeEventListener('pointerdown', saisir);
      elFenetre.removeEventListener('click', surClic, true);
      elFenetre.removeEventListener('wheel', surMolette);
      elFenetre.removeEventListener('dragstart', sansGlisserImage);
      elPiste.removeEventListener('focusin', surFocus);
      elPiste.removeEventListener('focusout', surSortie);
      arret.current.focus = false;
      items.forEach((item) => { item.style.transform = ''; });
      elPiste.style.transform = '';
    };
  }, [pause, liste.length]);

  if (!liste.length) return null;
  // La seconde copie ne sert qu'à boucler sans trou ; elle est cachée aux lecteurs d'écran.
  const cartes = [false, true];

  return (
    <div className="galerie">
      <div
        ref={fenetre}
        className="galerie-fenetre"
      >
        <ul ref={piste} className="galerie-piste" aria-label={`Les années, de ${PREMIERE} à ${DERNIERE}`}>
          {cartes.map((copie) => liste.map(({ annee, oeuvre }) => (
            <Carte key={`${copie ? 'b' : 'a'}-${annee.annee}`} annee={annee} oeuvre={oeuvre} copie={copie} />
          )))}
        </ul>
      </div>
      <button type="button" className="galerie-pause" aria-pressed={pause} onClick={() => setPause((p) => !p)}>
        <Icone nom={pause ? 'droite' : 'pause'} taille={16} />
        {pause ? 'Reprendre le défilement' : 'Mettre en pause'}
      </button>
    </div>
  );
}
