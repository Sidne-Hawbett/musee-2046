import { create } from 'zustand';
import { lireStockage, ecrireStockage } from '../utils/stockage.js';

const CLE = 'musee2046.reglages';

export const DEFAUTS = {
  taille: 100, // % de la taille de texte
  theme: 'auto', // auto | clair | sombre | contraste
  policeLisible: false,
  interligne: false,
  mouvementReduit: false,
  effacement: true, // effet « souvenirs qui s'effacent »
  facileALire: false,
  narrateur: true, // voix du Voyageur : narration immersive avant la fiche
  couloir3d: true, // effet de profondeur (parallaxe) dans la galerie
  legendes: false, // sous-titres de la visite immersive (bouton « Sous-titres »)
  commandesVisibles: null, // null : seulement pour qui navigue au clavier
  transitionEpoque: true, // voyage dans le temps au changement d'époque
  fondAnime: true, // mouvement lent de la photo de fond
  anneesGeantes: true, // millésimes de l'époque en filigrane
  demarrageAnime: true, // aiguille et années de l'écran de démarrage
  ambiance: true, // ambiance des époques : photos étalonnées, cadres, carte d'entrée
};

const mq = (requete) => window.matchMedia(requete);
const mqMouvement = mq('(prefers-reduced-motion: reduce)');
const mqContraste = mq('(prefers-contrast: more)');

export const useReglages = create(() => ({
  r: { ...DEFAUTS, ...lireStockage(CLE, {}) },
  systemeMouvementReduit: mqMouvement.matches,
  systemeContraste: mqContraste.matches,
}));

mqMouvement.addEventListener?.('change', (e) => useReglages.setState({ systemeMouvementReduit: e.matches }));
mqContraste.addEventListener?.('change', (e) => useReglages.setState({ systemeContraste: e.matches }));

export const changerReglage = (cle, valeur) =>
  useReglages.setState((s) => ({ r: { ...s.r, [cle]: valeur } }));
export const reinitialiserReglages = () => useReglages.setState({ r: { ...DEFAUTS } });

export const mouvementReduitEffectif = (s) => s.r.mouvementReduit || s.systemeMouvementReduit;
export const contrasteEffectif = (s) => s.r.theme === 'contraste' || (s.r.theme === 'auto' && s.systemeContraste);
// L'effacement et la parallaxe ne sont jamais actifs en contraste élevé ou en mouvement réduit.
export const effacementActif = (s) => s.r.effacement && !mouvementReduitEffectif(s) && !contrasteEffectif(s);
export const parallaxeActive = (s) => s.r.couloir3d && !mouvementReduitEffectif(s) && !contrasteEffectif(s);

// Les effets du cadran suivent la même règle : leur interrupteur, et jamais en contraste élevé
// ni en mouvement réduit.
const effet = (cle) => (s) => s.r[cle] && !mouvementReduitEffectif(s) && !contrasteEffectif(s);
export const voyageActif = effet('transitionEpoque');
export const fondAnimeActif = effet('fondAnime');
export const anneesGeantesActives = effet('anneesGeantes');
export const demarrageActif = effet('demarrageAnime');
// L'ambiance reste en mouvement réduit (elle est alors immobile), jamais en contraste élevé.
export const ambianceActive = (s) => s.r.ambiance && !contrasteEffectif(s);

// Les réglages ne font que changer des attributs sur <html>, que le CSS traduit en variables.
function appliquer(s) {
  const html = document.documentElement;
  html.style.fontSize = `${s.r.taille}%`;
  html.dataset.theme = s.r.theme;
  html.classList.toggle('contraste-eleve', contrasteEffectif(s));
  html.classList.toggle('police-lisible', s.r.policeLisible);
  html.classList.toggle('interligne', s.r.interligne);
  html.classList.toggle('texte-grand', s.r.taille >= 140);
  html.classList.toggle('mouvement-reduit', mouvementReduitEffectif(s));
  html.classList.toggle('fond-anime', fondAnimeActif(s));
  html.classList.toggle('ambiance', ambianceActive(s));
  ecrireStockage(CLE, s.r);
}
appliquer(useReglages.getState());
useReglages.subscribe(appliquer);
