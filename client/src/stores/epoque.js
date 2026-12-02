import { useEffect } from 'react';
import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';
import { useMusee } from './musee.js';
import { useReglages, voyageActif } from './reglages.js';

// Époque choisie sur le cadran du temps. Elle change les couleurs et la texture de tout le
// musée, jamais la mise en page. « choisie » reste faux tant qu'on n'a pas touché au cadran :
// rien n'est alors filtré.
const CLE = 'musee2046.epoque';
export const EPOQUE_PAR_DEFAUT = '2016-2026';
export const DUREE_VOYAGE = 800; // ms, comme dans styles/voyage.css
const JETONS = ['fond', 'fond-2', 'texte', 'texte-doux', 'accent', 'accent-texte', 'ligne', 'nuit', 'nuit-accent'];

const memorise = lireStockage(CLE, null);

export const useEpoque = create(() => ({
  id: memorise?.id ?? EPOQUE_PAR_DEFAUT,
  annee: memorise?.annee ?? null,
  theme: memorise?.theme ?? null, // copie des jetons, pour colorer avant le chargement
  choisie: Boolean(memorise),
  version: 0, // augmente à chaque changement d'époque demandé par le visiteur
  annonce: '',
  vue: null, // époque de l'œuvre regardée ; elle donne alors l'ambiance
  voyage: null, // dernier changement d'époque animé : { n, de, vers, sens, heure }
}));

export const dansEpoque = (oeuvre, e) =>
  e.debut == null ? oeuvre.annee == null : oeuvre.annee != null && oeuvre.annee >= e.debut && oeuvre.annee <= e.fin;

export const anneesTexte = (e) => (e.debut == null ? 'sans date' : `${e.debut}–${e.fin}`);

// Graduation du cadran : un cran par année (seulement les années à œuvres pour une époque
// comprimée), plus un dernier pour « hors du temps », noté comme l'année qui suit la fin.
export function graduation(epoques) {
  const datees = epoques.filter((e) => e.debut != null);
  const fin = Math.max(...datees.map((e) => e.fin));
  const hors = epoques.find((e) => e.debut == null);
  const crans = datees.flatMap((e) => e.arrets ?? Array.from({ length: e.fin - e.debut + 1 }, (_, i) => e.debut + i));
  if (hors) crans.push(fin + 1);
  return { crans, fin, hors };
}

// Rang du cran le plus proche d'une année.
export const rangDe = (crans, annee) =>
  crans.reduce((meilleur, a, i) => (Math.abs(a - annee) < Math.abs(crans[meilleur] - annee) ? i : meilleur), 0);

export function epoqueDeLAnnee(epoques, annee) {
  const { fin, hors } = graduation(epoques);
  if (hors && annee > fin) return hors;
  return epoques.find((e) => e.debut != null && annee >= e.debut && annee <= e.fin) ?? epoques[0];
}

// Position « calée » d'une époque : le milieu de sa plage.
export function station(epoques, e) {
  if (e.debut == null) return graduation(epoques).fin + 1;
  return e.arrets ? e.arrets[Math.floor(e.arrets.length / 2)] : Math.round((e.debut + e.fin) / 2);
}

// Voyage dans le temps : le fond fonce vers l'avant (futur) ou recule (passé), la neige de
// radio passe, les années défilent sur le cadran. Le texte n'est jamais touché.
let minuterie;
function voyager(sens) {
  if (!voyageActif(useReglages.getState())) return false;
  const html = document.documentElement;
  clearTimeout(minuterie);
  html.classList.remove('syntonise', 'voyage');
  void html.offsetWidth; // relance les animations si un voyage est en cours
  html.dataset.voyage = sens;
  html.classList.add('syntonise', 'voyage');
  minuterie = setTimeout(() => {
    html.classList.remove('syntonise', 'voyage');
    delete html.dataset.voyage;
  }, DUREE_VOYAGE);
  return true;
}

let departs = 0;

export function regler(epoque, annee) {
  const avant = useEpoque.getState();
  const change = avant.id !== epoque.id || !avant.choisie;
  let voyage = null;
  if (avant.id !== epoque.id) {
    const { epoques } = useMusee.getState();
    const ancienne = epoques.find((e) => e.id === avant.id);
    const de = avant.annee ?? (ancienne ? station(epoques, ancienne) : annee);
    const sens = annee >= de ? 'futur' : 'passe';
    departs += 1;
    if (voyager(sens)) voyage = { n: departs, de, vers: annee, sens, heure: performance.now() };
  }
  useEpoque.setState({
    ...(avant.id !== epoque.id ? { voyage } : {}),
    id: epoque.id,
    vue: null, // un réglage au cadran se voit tout de suite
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
function appliquer({ id, vue, annee, theme, choisie }) {
  const html = document.documentElement;
  html.dataset.epoque = vue ?? id; // styles/ambiance.css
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

// L'époque d'une œuvre (rien pour une image qui n'en est pas une).
export const useEreDe = (oeuvre) =>
  useMusee((s) => (oeuvre?.annee === undefined ? undefined : s.epoques.find((e) => dansEpoque(oeuvre, e))?.id));

// Tant qu'une œuvre est regardée, l'ambiance du musée est celle de son époque.
export function useEreVue(oeuvre) {
  const ere = useEreDe(oeuvre);
  useEffect(() => {
    if (!ere) return undefined;
    useEpoque.setState({ vue: ere });
    return () => useEpoque.setState({ vue: null });
  }, [ere]);
}

export function useEpoqueCourante() {
  const id = useEpoque((s) => s.id);
  return useMusee((s) => s.epoques.find((e) => e.id === id));
}
