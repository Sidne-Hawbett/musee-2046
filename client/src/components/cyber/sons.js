import { useCyber } from '../../stores/cyber.js';

// Effets sonores discrets, synthétisés sur place (Web Audio) : aucun fichier, aucune requête.
// Muets par défaut : ils ne jouent que si le joueur les a activés (bouton « Sons »).
let contexte = null;

function audio() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  contexte ??= new Ctx();
  if (contexte.state === 'suspended') contexte.resume();
  return contexte;
}

// Une note : fréquence (Hz), départ et durée (s), forme d'onde, volume (très bas).
function note(ctx, { f, debut = 0, duree = 0.15, onde = 'sine', volume = 0.05, glisse }) {
  const t = ctx.currentTime + debut;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = onde;
  osc.frequency.setValueAtTime(f, t);
  if (glisse) osc.frequency.exponentialRampToValueAtTime(glisse, t + duree);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duree + 0.02);
}

const MOTIFS = {
  // Les crans du cadran qui tourne
  cadran: (ctx) => [0, 0.12, 0.24, 0.36, 0.5].forEach((d) => note(ctx, { f: 1800, debut: d, duree: 0.03, onde: 'square', volume: 0.015 })),
  // Le coffre résiste : un son grave qui retombe
  echec: (ctx) => note(ctx, { f: 220, glisse: 140, duree: 0.35, onde: 'triangle', volume: 0.06 }),
  // Le coffre s'ouvre : trois notes qui montent
  ouverture: (ctx) => [523.25, 659.25, 783.99].forEach((f, i) => note(ctx, { f, debut: i * 0.11, duree: 0.45, volume: 0.045 })),
  // Une bonne décision : deux notes claires
  bonne: (ctx) => [659.25, 987.77].forEach((f, i) => note(ctx, { f, debut: i * 0.09, duree: 0.3, volume: 0.04 })),
  // Une décision ratée : une note neutre
  ratee: (ctx) => note(ctx, { f: 330, duree: 0.25, onde: 'triangle', volume: 0.04 }),
};

export function jouer(nom) {
  if (!useCyber.getState().sons) return;
  try {
    const ctx = audio();
    if (ctx) MOTIFS[nom]?.(ctx);
  } catch {
    // Pas de son : le jeu continue sans.
  }
}
