import { useCallback, useEffect, useRef, useState } from 'react';
import { useReglages } from '../stores/reglages.js';

// Lecture à voix haute avec l'API Web Speech du navigateur (gratuit, rien côté serveur).
// Mode « Voyageur » : voix un peu plus grave et plus lente, phrases dites une à une avec
// de courtes pauses, comme un narrateur qui se souvient.
export const paroleDisponible = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Une seule lecture à la fois : on mémorise celle qui a la parole.
let proprietaire = null;

function choisirVoix() {
  const voix = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('fr'));
  // On préfère une voix « naturelle » quand le navigateur en propose.
  return voix.find((v) => /natural|online|google/i.test(v.name)) || voix[0] || null;
}

// Découpe en phrases : plus fiable (certains navigateurs coupent les longs textes). Chaque
// phrase garde le rang du texte dont elle vient.
function phrases(textes) {
  return textes.flatMap((t, rang) => (String(t).match(/[^.!?…]+[.!?…]*/g) || [])
    .map((p) => ({ texte: p.trim(), rang }))
    .filter((p) => p.texte));
}

export function useParole(segments) {
  const [etat, setEtat] = useState('arret'); // arret | lecture | pause
  const [courant, setCourant] = useState(-1); // rang du segment lu
  const jeton = useRef(null);
  const cle = segments.join('\n');

  const arreter = useCallback(() => {
    if (jeton.current && proprietaire?.jeton === jeton.current) {
      proprietaire = null;
      window.speechSynthesis.cancel();
    }
    jeton.current = null;
    setEtat('arret');
  }, []);

  const lire = useCallback(() => {
    if (!paroleDisponible) return;
    proprietaire?.rendre();
    window.speechSynthesis.cancel();
    const moi = {};
    jeton.current = moi;
    proprietaire = {
      jeton: moi,
      rendre: () => {
        jeton.current = null;
        setEtat('arret');
      },
    };
    const liste = phrases(cle.split('\n'));
    const voyageur = useReglages.getState().r.narrateur;
    const voix = choisirVoix();
    setEtat('lecture');
    setCourant(liste[0]?.rang ?? -1);
    liste.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.texte);
      u.lang = 'fr-FR';
      if (voix) u.voice = voix;
      u.rate = voyageur ? 0.88 : 0.95;
      u.pitch = voyageur ? 0.85 : 1;
      u.onstart = () => jeton.current === moi && setCourant(p.rang);
      u.onend = u.onerror = () => {
        if (jeton.current !== moi || i !== liste.length - 1) return;
        jeton.current = null;
        proprietaire = null;
        setEtat('arret');
      };
      window.speechSynthesis.speak(u);
    });
  }, [cle]);

  const pauseReprise = useCallback(() => {
    if (etat === 'pause') {
      window.speechSynthesis.resume();
      setEtat('lecture');
    } else if (etat === 'lecture') {
      window.speechSynthesis.pause();
      setEtat('pause');
    }
  }, [etat]);

  // Le texte change ou le composant disparaît : on se tait.
  useEffect(() => arreter, [cle, arreter]);

  const statut = etat === 'arret' ? '' : etat === 'pause' ? 'Lecture en pause' : 'Lecture en cours';
  return { etat, statut, courant: etat === 'arret' ? -1 : courant, lire, pauseReprise, arreter };
}
