import { useEffect, useRef, useState } from 'react';
import { anneeTexte } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import { effacementActif, parallaxeActive, useReglages } from '../../stores/reglages.js';
import { BaieEntree, BaieOeuvre, Decor } from './Baie.jsx';

// Dans les grandes salles, seules les œuvres proches de la caméra reçoivent leur image.
const VOISINES = 3;

// La scène : un long mur que la caméra longe. Tout est en CSS et SVG.
export default function Scene({
  salle, oeuvres, index, zoom, restauree,
  interactive, onChoisir, onOuvrir, onPrecedent, onSuivant,
}) {
  const visitees = useMemoire((s) => s.visitees);
  const effacement = useReglages(effacementActif);
  const parallaxe = useReglages(parallaxeActive);
  const scene = useRef(null);
  const depart = useRef(null);
  const aGlisse = useRef(false);
  const [glisse, setGlisse] = useState(0);

  // Si le focus était sur un cadre, il suit la caméra.
  useEffect(() => {
    const actif = document.activeElement;
    if (!scene.current.contains(actif) || !actif.classList.contains('cadre')) return;
    const cible = scene.current.querySelector(`.cadre[data-position="${index}"]`);
    if (cible && cible !== actif) cible.focus({ preventScroll: true });
    else if (!cible) scene.current.closest('main')?.focus({ preventScroll: true });
  }, [index]);

  // Glisser (souris ou doigt) pour passer d'une œuvre à l'autre.
  function appui(e) {
    if (e.button !== 0) return;
    depart.current = { x: e.clientX, y: e.clientY };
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
    setGlisse(dx);
  }
  function relache(e) {
    if (!depart.current) return;
    const dx = e.clientX - depart.current.x;
    depart.current = null;
    setGlisse(0);
    if (!aGlisse.current || e.type === 'pointercancel') return;
    if (dx < -60) onSuivant?.();
    else if (dx > 60) onPrecedent?.();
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
      className={`scene${glisse ? ' scene-glisse' : ''}`}
      onPointerDown={appui}
      onPointerMove={mouvement}
      onPointerUp={relache}
      onPointerCancel={relache}
      onClickCapture={filtrerClic}
    >
      <div
        className="camera galerie"
        style={{
          '--zoom': zoom,
          '--index': index,
          '--glisse': `${glisse}px`,
          '--parallaxe': parallaxe ? 1 : 0,
        }}
      >
        <Decor />
        {/* La clé évite un long travelling quand on change de salle */}
        <div className="piste" key={salle.id}>
          <BaieEntree salle={salle} active={index === 0} />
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
