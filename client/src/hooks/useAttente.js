import { useEffect, useRef, useState } from 'react';

const MINIMUM = 400; // ms : une fois affiché, l'écran d'attente ne clignote pas

/*
 * Faut-il montrer un écran d'attente ? Il apparaît après « delai » ms d'attente réelle et
 * reste au moins 400 ms ; aucune autre durée n'est ajoutée au chargement.
 */
export function useAttente(enCours, delai = 0) {
  const [montre, setMontre] = useState(enCours && delai === 0);
  const depuis = useRef(montre ? performance.now() : 0);

  useEffect(() => {
    if (enCours === montre) return undefined;
    const attente = enCours ? delai : Math.max(0, MINIMUM - (performance.now() - depuis.current));
    const t = setTimeout(() => {
      if (enCours) depuis.current = performance.now();
      setMontre(enCours);
    }, attente);
    return () => clearTimeout(t);
  }, [enCours, montre, delai]);

  return montre;
}
