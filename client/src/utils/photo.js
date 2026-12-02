import { create } from 'zustand';
import { contrasteEffectif, useReglages } from '../stores/reglages.js';

// Photos des œuvres : fichiers libres de droits dans client/public/images/oeuvres/.
// Si un fichier manque, l'œuvre retombe sur sa planche générée, sans crédit ni texte de photo.
const useAbsentes = create(() => ({ adresses: new Set() }));

export const signalerPhotoAbsente = (src) =>
  useAbsentes.setState((s) => ({ adresses: new Set(s.adresses).add(src) }));

// On ne garde que le nom du fichier : il se remplace en déposant un fichier du même nom.
function adresse(oeuvre) {
  const nom = (oeuvre.image.fichier || `${oeuvre.id}.jpg`).split(/[\\/]/).pop();
  return `/images/oeuvres/${encodeURIComponent(nom)}`;
}

// Décor d'une époque ou d'une salle (champ « photo » ajouté par l'API quand le fichier existe).
// Jamais en contraste élevé : la photo n'est alors ni affichée ni téléchargée.
export function useDecor(element) {
  const contraste = useReglages(contrasteEffectif);
  const src = element?.photo ?? null;
  const absente = useAbsentes((s) => s.adresses.has(src));
  return contraste || absente ? null : src;
}

// Un décor a un crédit à montrer s'il est affiché et que son auteur ou sa licence sont connus.
export const aUnCredit = (element) => Boolean(element?.image?.credit || element?.image?.licence);

export function usePhoto(oeuvre) {
  const src = oeuvre?.image ? adresse(oeuvre) : null;
  const absente = useAbsentes((s) => s.adresses.has(src));
  if (!src || absente) return null;
  return { ...oeuvre.image, src, alt: oeuvre.image.alt || oeuvre.alt };
}
