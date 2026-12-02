import { useEffect, useState } from 'react';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { useClavier } from './useClavier.js';

const DELAI = 3000; // ms sans geste avant que les commandes ne s'effacent
const GESTES = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin'];

/*
 * Les commandes de la visite s'effacent quand on ne touche à rien. Jamais quand le focus
 * clavier ou le pointeur est dessus, quand un panneau est ouvert, avec les animations
 * réduites, ou avec « Garder les commandes visibles » (actif d'office au clavier).
 */
export function useCalme(retenu) {
  const reduit = useReglages(mouvementReduitEffectif);
  const choix = useReglages((s) => s.r.commandesVisibles);
  const clavier = useClavier();
  const permis = !retenu && !reduit && !(choix ?? clavier);
  const [calme, setCalme] = useState(false);

  useEffect(() => {
    if (!permis) return undefined;
    let minuterie;
    const occupe = () => {
      const actif = document.activeElement;
      return Boolean(
        (actif?.closest?.('[data-hud]') && actif.matches(':focus-visible'))
        || document.querySelector('[data-hud]:hover, [data-hud] [aria-expanded="true"], dialog[open]'),
      );
    };
    const reveil = () => {
      setCalme(false);
      clearTimeout(minuterie);
      minuterie = setTimeout(() => !occupe() && setCalme(true), DELAI);
    };
    GESTES.forEach((g) => window.addEventListener(g, reveil, { passive: true }));
    reveil();
    return () => {
      clearTimeout(minuterie);
      GESTES.forEach((g) => window.removeEventListener(g, reveil));
    };
  }, [permis]);

  return permis && calme;
}
