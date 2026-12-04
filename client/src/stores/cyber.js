import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.cyber';

// Progression du Cyber Escape Challenge, dans ce navigateur seulement :
// - jetons : la preuve signée de chaque coffre ouvert ;
// - dossiers : ce que chaque coffre contenait ;
// - stats : essais, indices demandés, heures de début et de fin, pour le rapport final.
// Jamais la réponse tapée par le joueur.
const VIDE = { jetons: {}, dossiers: {}, stats: {} };
const lu = lireStockage(CLE, VIDE);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const depart = { jetons: objet(lu?.jetons), dossiers: objet(lu?.dossiers), stats: objet(lu?.stats) };

const STAT_VIDE = { essais: 0, indices: 0, debut: null, fin: null };

export const useCyber = create((set, get) => {
  const enregistrer = (partiel) => {
    const etat = { ...get(), ...partiel };
    ecrireStockage(CLE, { jetons: etat.jetons, dossiers: etat.dossiers, stats: etat.stats });
    set(partiel);
  };
  const modifierStat = (n, f) => {
    const actuelle = { ...STAT_VIDE, ...get().stats[n] };
    enregistrer({ stats: { ...get().stats, [n]: { ...actuelle, ...f(actuelle) } } });
  };
  return {
    ...depart,

    commencer(n) {
      if (!get().stats[n]?.debut) modifierStat(n, () => ({ debut: Date.now() }));
    },
    compterEssai(n) {
      modifierStat(n, (s) => ({ essais: s.essais + 1 }));
    },
    demanderIndice(n) {
      modifierStat(n, (s) => ({ indices: s.indices + 1 }));
    },
    reussir(n, jeton, dossier) {
      const { jetons, dossiers } = get();
      enregistrer({ jetons: { ...jetons, [n]: jeton }, dossiers: { ...dossiers, [n]: dossier } });
      modifierStat(n, () => ({ fin: Date.now() }));
    },
    recommencer() {
      enregistrer(VIDE);
    },
  };
});

// Premier coffre encore scellé (ou total + 1 si tout est ouvert).
export const coffreCourant = (dossiers, total) => {
  for (let n = 1; n <= total; n++) if (!dossiers[n]) return n;
  return total + 1;
};

// Bilan de la mission : essais ratés et indices coûtent chacun un point.
export function bilan(stats, total) {
  const liste = Array.from({ length: total }, (_, i) => ({ ...STAT_VIDE, ...stats[i + 1] }));
  const essais = liste.reduce((t, s) => t + s.essais, 0);
  const rates = liste.reduce((t, s) => t + Math.max(0, s.essais - 1), 0);
  const indices = liste.reduce((t, s) => t + s.indices, 0);
  const debuts = liste.map((s) => s.debut).filter(Boolean);
  const fins = liste.map((s) => s.fin).filter(Boolean);
  const duree = debuts.length && fins.length ? Math.max(0, Math.max(...fins) - Math.min(...debuts)) : 0;
  const penalites = rates + indices;
  const rang = penalites <= 2
    ? { nom: 'Sentinelle', texte: 'Presque aucun faux pas : vous lisez une attaque comme un livre ouvert.' }
    : penalites <= 6
      ? { nom: 'Analyste', texte: 'Méthodique et tenace : vous avez remonté la piste jusqu\'au bout.' }
      : { nom: 'Recrue prometteuse', texte: 'Vous avez tenu bon jusqu\'au dernier coffre. Rejouez sans indice pour monter en grade !' };
  return { essais, rates, indices, duree, rang, liste };
}

export const formaterDuree = (ms) => {
  const min = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (min >= 60) return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
  return min ? `${min} min ${String(s).padStart(2, '0')} s` : `${s} s`;
};
