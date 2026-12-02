import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';
import { useMusee } from './musee.js';
import { contrasteEffectif, mouvementReduitEffectif, useReglages } from './reglages.js';

// Époque choisie sur le cadran du temps. Elle change les couleurs et la texture de tout le
// musée, jamais la mise en page. « choisie » reste faux tant qu'on n'a pas touché au cadran :
// rien n'est alors filtré.
const CLE = 'musee2046.epoque';
export const EPOQUE_PAR_DEFAUT = '2016-2026';
const DUREE_SYNTONISATION = 400;
const JETONS = ['fond', 'fond-2', 'texte', 'texte-doux', 'accent', 'accent-texte', 'ligne', 'nuit', 'nuit-accent'];

const memorise = lireStockage(CLE, null);

export const useEpoque = create(() => ({
  id: memorise?.id ?? EPOQUE_PAR_DEFAUT,
  annee: memorise?.annee ?? null,
  theme: memorise?.theme ?? null, // copie des jetons, pour colorer avant le chargement
  choisie: Boolean(memorise),
  version: 0, // augmente à chaque changement d'époque demandé par le visiteur
  annonce: '',
}));

export const dansEpoque = (oeuvre, e) =>
  e.debut == null ? oeuvre.annee == null : oeuvre.annee != null && oeuvre.annee >= e.debut && oeuvre.annee <= e.fin;

export const anneesTexte = (e) => (e.debut == null ? 'sans date' : `${e.debut}–${e.fin}`);

// Graduation du cadran : une position par année, plus une dernière pour « hors du temps ».
export function graduation(epoques) {
  const datees = epoques.filter((e) => e.debut != null);
  const min = Math.min(...datees.map((e) => e.debut));
  const fin = Math.max(...datees.map((e) => e.fin));
  const hors = epoques.find((e) => e.debut == null);
  return { min, fin, max: hors ? fin + 1 : fin, hors };
}

export function epoqueDeLAnnee(epoques, annee) {
  const { fin, hors } = graduation(epoques);
  if (hors && annee > fin) return hors;
  return epoques.find((e) => e.debut != null && annee >= e.debut && annee <= e.fin) ?? epoques[0];
}

// Position « calée » d'une époque : le milieu de sa plage.
export const station = (epoques, e) =>
  e.debut == null ? graduation(epoques).max : Math.round((e.debut + e.fin) / 2);

let minuterie;
function syntoniser() {
  const reglages = useReglages.getState();
  if (!reglages.r.transitionEpoque || mouvementReduitEffectif(reglages) || contrasteEffectif(reglages)) return;
  const html = document.documentElement;
  clearTimeout(minuterie);
  html.classList.remove('syntonise');
  void html.offsetWidth; // relance l'animation si une autre est en cours
  html.classList.add('syntonise');
  minuterie = setTimeout(() => html.classList.remove('syntonise'), DUREE_SYNTONISATION);
}

export function regler(epoque, annee) {
  const avant = useEpoque.getState();
  const change = avant.id !== epoque.id || !avant.choisie;
  if (avant.id !== epoque.id) syntoniser();
  useEpoque.setState({
    id: epoque.id,
    annee,
    theme: epoque.theme,
    choisie: true,
    ...(change
      ? {
        version: avant.version + 1,
        annonce: `Époque : ${epoque.nom}, ${anneesTexte(epoque)}`,
      }
      : {}),
  });
}

// L'époque ne fait que poser des attributs et des variables sur <html> ; styles/epoques.css
// décide quand les appliquer (les réglages de couleurs du visiteur l'emportent).
function appliquer({ id, annee, theme, choisie }) {
  const html = document.documentElement;
  html.dataset.epoque = id;
  const habiller = id !== EPOQUE_PAR_DEFAUT && theme;
  if (habiller) {
    html.dataset.epoqueTheme = theme.mode;
    html.dataset.texture = theme.texture;
  } else {
    delete html.dataset.epoqueTheme;
    delete html.dataset.texture;
  }
  for (const jeton of JETONS) {
    if (habiller) html.style.setProperty(`--ep-${jeton}`, theme[jeton]);
    else html.style.removeProperty(`--ep-${jeton}`);
  }
  if (choisie) ecrireStockage(CLE, { id, annee, theme });
}
appliquer(useEpoque.getState());
useEpoque.subscribe(appliquer);

// Au chargement des données, on reprend les jetons à jour (ou l'époque par défaut si elle
// n'existe plus).
useMusee.subscribe(({ epoques }, avant) => {
  if (epoques === avant.epoques || !epoques.length) return;
  const { id } = useEpoque.getState();
  const e = epoques.find((x) => x.id === id) ?? epoques.find((x) => x.id === EPOQUE_PAR_DEFAUT);
  if (e) useEpoque.setState({ id: e.id, theme: e.theme });
});

export function useEpoqueCourante() {
  const id = useEpoque((s) => s.id);
  return useMusee((s) => s.epoques.find((e) => e.id === id));
}
