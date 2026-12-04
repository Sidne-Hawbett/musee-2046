// Ce qui manque à une fiche, et les longueurs conseillées des textes.
import { dansEpoque } from '../stores/epoque.js';

// Limites éditoriales, en mots : conseillées et signalées, jamais bloquantes.
export const LIMITES_MOTS = { texte: 70, facile: 40, origine2026: 40, narration: 30 };

const NOMS_TEXTES = { texte: 'texte', facile: 'texte facile à lire', origine2026: 'origine en 2026', narration: 'souvenir du Voyageur' };

export const compterMots = (texte) => String(texte ?? '').split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;

const champsTropLongs = (o) => Object.entries(LIMITES_MOTS).filter(([cle, max]) => compterMots(o[cle]) > max).map(([cle]) => cle);

export const textesTropLongs = (o) => champsTropLongs(o).map((cle) => NOMS_TEXTES[cle]);

// Une ligne de « À faire » : ce qui manque, le bouton qui le dit, et où aller dans la fiche.
export function geste(oeuvre, manque) {
  if (manque === 'photo') return { constat: 'sans photo', action: 'Ajouter une photo', ouvrir: 'photo' };
  if (manque === 'source') return { constat: 'sans source', action: 'Ajouter une source', ouvrir: 'sources.0.titre' };
  const champ = champsTropLongs(oeuvre)[0];
  return { constat: `trop long : ${NOMS_TEXTES[champ]}`, action: 'Raccourcir le texte', ouvrir: champ };
}

export const MANQUES = { photo: 'sans photo', source: 'sans source', long: 'texte trop long' };

export function manques(o) {
  const liste = [];
  if (!o.image) liste.push('photo');
  if (!o.sources?.length) liste.push('source');
  if (textesTropLongs(o).length) liste.push('long');
  return liste;
}

export const epoqueDe = (oeuvre, epoques) => epoques.find((e) => dansEpoque(oeuvre, e));

// Les vues en onglets de la liste. « manques » est déjà posé sur chaque œuvre.
export const VUES = [
  { id: 'toutes', nom: 'Toutes', garde: () => true },
  { id: 'a-completer', nom: 'À compléter', garde: (o) => o.manques.length > 0 },
  { id: 'sans-photo', nom: 'Sans photo', garde: (o) => o.manques.includes('photo') },
  { id: 'futurs', nom: 'Futurs', garde: (o) => o.type === 'futur' },
  { id: 'origines', nom: 'Origines', garde: (o, epoques) => epoques.some((e) => e.id === 'origines' && dansEpoque(o, e)) },
];

// Enregistre sur l'ordinateur les fiches telles que l'espace admin les connaît.
export function exporterOeuvres(oeuvres) {
  const fiches = oeuvres.map(({ manques: m, ere, ...o }) => o);
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(fiches, null, 2)}\n`], { type: 'application/json' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `musee2046-oeuvres-${new Date().toISOString().slice(0, 10)}.json`;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const nOeuvres = (n) => `${n} œuvre${n > 1 ? 's' : ''}`;

export const normaliser = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
