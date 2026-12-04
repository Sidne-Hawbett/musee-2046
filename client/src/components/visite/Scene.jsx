import { useEffect, useRef, useState } from 'react';
import { anneeTexte } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import { effacementActif, mouvementReduitEffectif, parallaxeActive, useReglages } from '../../stores/reglages.js';
import { BaieEntree, BaieOeuvre, Decor } from './Baie.jsx';

// Nombre d'œuvres visibles de chaque côté sur l'arc cylindrique avant.
const VOISINES = 3;

// La scène : une galerie horizontale cinétique à œuvres décalées.
export default function Scene({
  salle, oeuvres, index, zoom, restauree,
  interactive, onChoisir, onOuvrir, onPrecedent, onSuivant,
}) {
  const visitees = useMemoire((s) => s.visitees);
  const effacement = useReglages(effacementActif);
  const parallaxe = useReglages(parallaxeActive);
  const mouvementReduit = useReglages(mouvementReduitEffectif);
  const scene = useRef(null);
  const depart = useRef(null);
  const aGlisse = useRef(false);
  const dernierX = useRef(0);
  const indexPrecedent = useRef(index);
  const verrouMolette = useRef(0);
  const [glisse, setGlisse] = useState(0);
  const [elan, setElan] = useState(0); // -1, 0 ou 1 pour le flou cinétique sur les images

  // Parallaxe 3D douce au mouvement du curseur (désactivée en mouvement réduit).
  function surCurseur(e) {
    if (mouvementReduit || !parallaxe || !scene.current) return;
    const r = scene.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    scene.current.style.setProperty('--cam-x', `${(nx * -8).toFixed(2)}deg`);
    scene.current.style.setProperty('--cam-y', `${(ny * 4).toFixed(2)}deg`);
    scene.current.style.setProperty('--cam-shift', `${(nx * -24).toFixed(1)}px`);
  }
  function surQuitterCurseur() {
    if (!scene.current) return;
    scene.current.style.setProperty('--cam-x', '0deg');
    scene.current.style.setProperty('--cam-y', '0deg');
    scene.current.style.setProperty('--cam-shift', '0px');
  }

  // Impulsion cinétique lors d'un changement d'œuvre (désactivée en mouvement réduit).
  useEffect(() => {
    const delta = index - indexPrecedent.current;
    indexPrecedent.current = index;
    if (!delta || mouvementReduit) return undefined;
    setElan(Math.sign(delta));
    const t = setTimeout(() => setElan(0), 420);
    return () => clearTimeout(t);
  }, [index, mouvementReduit]);

  // Si le focus était sur un cadre, il suit la caméra.
  useEffect(() => {
    const actif = document.activeElement;
    if (!scene.current.contains(actif) || !actif.classList.contains('cadre')) return;
    const cible = scene.current.querySelector(`.cadre[data-position="${index}"]`);
    if (cible && cible !== actif) cible.focus({ preventScroll: true });
    else if (!cible) scene.current.closest('main')?.focus({ preventScroll: true });
  }, [index]);

  // Molette / pavé tactile pour faire glisser la galerie.
  useEffect(() => {
    const el = scene.current;
    if (!el) return undefined;
    function surMolette(e) {
      if (document.querySelector('dialog[open]')) return;
      const axe = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(axe) < 12) return;
      e.preventDefault();
      const maintenant = Date.now();
      if (maintenant - verrouMolette.current < 340) return;
      verrouMolette.current = maintenant;
      if (axe > 0) onSuivant?.();
      else onPrecedent?.();
    }
    el.addEventListener('wheel', surMolette, { passive: false });
    return () => el.removeEventListener('wheel', surMolette);
  }, [onPrecedent, onSuivant]);

  // Glisser (souris ou doigt) pour passer d'une œuvre à l'autre.
  function appui(e) {
    if (e.button !== 0) return;
    depart.current = { x: e.clientX, y: e.clientY };
    dernierX.current = e.clientX;
    aGlisse.current = false;
  }
  function mouvement(e) {
    if (!depart.current) return;
    const dx = e.clientX - depart.current.x;
    const dy = e.clientY - depart.current.y;
    if (!aGlisse.current) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      aGlisse.current = true;
      scene.current.setPointerCapture?.(e.pointerId);
    }
    const vitesse = e.clientX - dernierX.current;
    dernierX.current = e.clientX;
    if (!mouvementReduit && Math.abs(vitesse) > 10) setElan(Math.sign(-vitesse));
    setGlisse(dx);
  }
  function relache(e) {
    if (!depart.current) return;
    const dx = e.clientX - depart.current.x;
    depart.current = null;
    setGlisse(0);
    setElan(0);
    if (!aGlisse.current || e.type === 'pointercancel') return;
    if (dx < -55) onSuivant?.();
    else if (dx > 55) onPrecedent?.();
  }
  // Le clic qui termine un glissé ne doit pas ouvrir une fiche.
  function filtrerClic(e) {
    if (!aGlisse.current) return;
    aGlisse.current = false;
    e.stopPropagation();
    e.preventDefault();
  }

  return (
    <div
      ref={scene}
      className={`scene${glisse ? ' scene-glisse' : ''}${elan && !mouvementReduit ? ' scene-elan' : ''}`}
      onPointerDown={appui}
      onPointerMove={(e) => {
        mouvement(e);
        surCurseur(e);
      }}
      onPointerUp={relache}
      onPointerCancel={relache}
      onPointerLeave={surQuitterCurseur}
      onClickCapture={filtrerClic}
    >
      <div
        className="camera galerie"
        style={{
          '--zoom': zoom,
          '--index': index,
          '--glisse': `${glisse}px`,
          '--glisse-deg': `${(glisse * -0.055).toFixed(2)}deg`,
          '--parallaxe': parallaxe ? 1 : 0,
          '--elan': elan,
          '--teinte': salle.couleur,
        }}
      >
        <Decor salle={salle} />
        {/* La clé évite un long travelling quand on change de salle */}
        <div className="piste" key={salle.id}>
          <BaieEntree salle={salle} active={index === 0} nbOeuvres={oeuvres.length} position={0} proche={index <= VOISINES} />
          {oeuvres.map((o, i) => {
            const position = i + 1;
            const visitee = visitees.has(o.id);
            const active = position === index;
            return (
              <BaieOeuvre
                key={o.id}
                oeuvre={o}
                couleur={salle.couleur}
                position={position}
                ecart={position - index}
                active={active}
                proche={Math.abs(position - index) <= VOISINES}
                effacee={!visitee && effacement}
                restauration={active && restauree === o.id && effacement}
                interactive={interactive(position)}
                libelle={`Œuvre ${position} sur ${oeuvres.length} : ${o.titre}, ${anneeTexte(o)}${active ? '. Ouvrir la fiche' : ''}`}
                onCadre={() => (active ? onOuvrir() : onChoisir(position))}
                onFocusCadre={() => !active && onChoisir(position)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
