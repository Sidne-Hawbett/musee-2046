import { create } from 'zustand';
import { lireStockage, ecrireStockage, effacerStockage } from '../utils/stockage.js';

const CLE = 'musee2046.cyber';
const CLE_SONS = 'musee2046.cyber.sons';

// Progression du Cyber Escape Challenge, propre à chaque visiteur et à sa session :
// gardée dans le sessionStorage de l'onglet, elle survit à un rechargement mais disparaît à la
// fermeture de l'onglet. Un autre visiteur, ou un nouvel onglet, trouve tous les coffres fermés.
// Le serveur ne garde rien : chaque coffre ouvert est prouvé par un jeton signé.
// - jetons : la preuve signée de chaque coffre ouvert ;
// - dossiers : ce que chaque coffre contenait ;
// - stats : essais, indices demandés, décision de sécurité, heures de début et de fin.
// Seule la préférence « sons » reste d'une visite à l'autre (localStorage).
// Jamais la réponse tapée par le joueur.
const VIDE = { jetons: {}, dossiers: {}, stats: {} };

// Ancienne version : la progression était dans le localStorage, partagée par tous les
// visiteurs d'un même navigateur. On n'en garde que la préférence sons, puis on l'efface.
const ancien = lireStockage(CLE, null);
if (ancien) {
  if (ancien.sons === true) ecrireStockage(CLE_SONS, true);
  effacerStockage(CLE);
}

const lu = lireStockage(CLE, VIDE, 'session');
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const depart = {
  jetons: objet(lu?.jetons),
  dossiers: objet(lu?.dossiers),
  stats: objet(lu?.stats),
  sons: lireStockage(CLE_SONS, false) === true,
};

const STAT_VIDE = { essais: 0, indices: 0, decision: null, debut: null, fin: null };

export const useCyber = create((set, get) => {
  const enregistrer = (partiel) => {
    const etat = { ...get(), ...partiel };
    ecrireStockage(CLE, { jetons: etat.jetons, dossiers: etat.dossiers, stats: etat.stats }, 'session');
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
    // La décision de sécurité qui suit chaque coffre : bonne (true) ou non (false), une fois.
    decider(n, bonne) {
      if (typeof get().stats[n]?.decision !== 'boolean') modifierStat(n, () => ({ decision: Boolean(bonne) }));
    },
    basculerSons() {
      const sons = !get().sons;
      ecrireStockage(CLE_SONS, sons);
      set({ sons });
    },
    reussir(n, jeton, dossier) {
      const { jetons, dossiers } = get();
      enregistrer({ jetons: { ...jetons, [n]: jeton }, dossiers: { ...dossiers, [n]: dossier } });
      modifierStat(n, () => ({ fin: Date.now() }));
    },
    recommencer() {
      enregistrer({ ...VIDE, sons: get().sons });
    },
  };
});

// Premier coffre encore scellé (ou total + 1 si tout est ouvert).
export const coffreCourant = (dossiers, total) => {
  for (let n = 1; n <= total; n++) if (!dossiers[n]) return n;
  return total + 1;
};

// Bilan de la mission : essais ratés, indices et mauvaises décisions coûtent chacun un point.
export function bilan(stats, total) {
  const liste = Array.from({ length: total }, (_, i) => ({ ...STAT_VIDE, ...stats[i + 1] }));
  const essais = liste.reduce((t, s) => t + s.essais, 0);
  const rates = liste.reduce((t, s) => t + Math.max(0, s.essais - 1), 0);
  const indices = liste.reduce((t, s) => t + s.indices, 0);
  const debuts = liste.map((s) => s.debut).filter(Boolean);
  const fins = liste.map((s) => s.fin).filter(Boolean);
  const duree = debuts.length && fins.length ? Math.max(0, Math.max(...fins) - Math.min(...debuts)) : 0;
  const decisions = liste.filter((s) => typeof s.decision === 'boolean');
  const bonnes = decisions.filter((s) => s.decision).length;
  const penalites = rates + indices + (decisions.length - bonnes);
  const rang = penalites <= 1
    ? { nom: 'Sentinelle', texte: 'Presque aucun faux pas : vous lisez une attaque comme un livre ouvert.' }
    : penalites <= 4
      ? { nom: 'Analyste', texte: 'Méthodique et tenace : vous avez remonté la piste jusqu\'au bout.' }
      : { nom: 'Recrue prometteuse', texte: 'Vous avez tenu bon jusqu\'au dernier coffre. Rejouez sans indice pour monter en grade !' };
  return { essais, rates, indices, duree, rang, liste, decisions: { bonnes, total: decisions.length }, penalites };
}

export const formaterDuree = (ms) => {
  const min = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (min >= 60) return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
  return min ? `${min} min ${String(s).padStart(2, '0')} s` : `${s} s`;
};
