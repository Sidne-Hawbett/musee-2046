// Ce qui manque à une fiche, et les longueurs conseillées des textes.
import { dansEpoque } from '../stores/epoque.js';

// Limites éditoriales, en mots : conseillées et signalées, jamais bloquantes.
export const LIMITES_MOTS = { texte: 70, facile: 40, origine2026: 40, narration: 30 };

const NOMS_TEXTES = { texte: 'texte', facile: 'texte facile à lire', origine2026: 'origine en 2026', narration: 'souvenir du Voyageur' };

export const compterMots = (texte) => String(texte ?? '').split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;

export const textesTropLongs = (o) =>
  Object.entries(LIMITES_MOTS).filter(([cle, max]) => compterMots(o[cle]) > max).map(([cle]) => NOMS_TEXTES[cle]);

export const MANQUES = { photo: 'sans photo', source: 'sans source', long: 'texte trop long' };

export function manques(o) {
  const liste = [];
  if (!o.image) liste.push('photo');
  if (!o.sources?.length) liste.push('source');
  if (textesTropLongs(o).length) liste.push('long');
  return liste;
}

export const epoqueDe = (oeuvre, epoques) => epoques.find((e) => dansEpoque(oeuvre, e));

export const nOeuvres = (n) => `${n} œuvre${n > 1 ? 's' : ''}`;

export const normaliser = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
