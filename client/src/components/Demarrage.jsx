import { useEffect, useRef } from 'react';
import { demarrageActif, useReglages } from '../stores/reglages.js';

const DEBUT = 2006;
const FIN = 2046;
const ALLER = 1600; // ms pour balayer le cadran d'un bout à l'autre

/*
 * « La machine à remonter le temps démarre » : l'aiguille balaie le cadran et les années
 * défilent pendant le chargement. Rien ne clignote ; en mouvement réduit, en contraste élevé
 * ou si l'effet est coupé, le cadran reste immobile. Seul le texte est annoncé.
 */
export default function Demarrage({ superpose = false }) {
  const anime = useReglages(demarrageActif);
  const aiguille = useRef(null);
  const annee = useRef(null);

  // Mise à jour directe du DOM, par « transform » : aucun rendu React par image.
  useEffect(() => {
    if (!anime) return undefined;
    // Les éléments sont retenus ici : une image peut encore arriver pendant la fermeture,
    // quand les références sont déjà vidées.
    const trait = aiguille.current;
    const compteur = annee.current;
    const depart = performance.now();
    let image;
    function avancer(maintenant) {
      const t = ((maintenant - depart) % (2 * ALLER)) / ALLER;
      const p = (1 - Math.cos(Math.PI * t)) / 2; // aller-retour en douceur
      trait.style.transform = `translateX(${p * 100}%)`;
      const texte = String(Math.round(DEBUT + p * (FIN - DEBUT)));
      if (compteur.textContent !== texte) compteur.textContent = texte;
      image = requestAnimationFrame(avancer);
    }
    image = requestAnimationFrame(avancer);
    return () => cancelAnimationFrame(image);
  }, [anime]);

  return (
    <div className={`demarrage${superpose ? ' demarrage-superpose' : ''}`} role="status">
      <div className="demarrage-appareil" aria-hidden="true">
        <span ref={annee} className="demarrage-annee">2026</span>
        <div className="demarrage-bande">
          <div className="demarrage-traits" />
          <div ref={aiguille} className="demarrage-course"><span /></div>
        </div>
        <div className="demarrage-bornes"><span>{DEBUT}</span><span>{FIN}</span></div>
      </div>
      <p>Calibrage du cadran temporel…</p>
    </div>
  );
}
