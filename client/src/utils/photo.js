import { create } from 'zustand';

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

export function usePhoto(oeuvre) {
  const src = oeuvre?.image ? adresse(oeuvre) : null;
  const absente = useAbsentes((s) => s.adresses.has(src));
  if (!src || absente) return null;
  return { ...oeuvre.image, src, alt: oeuvre.image.alt || oeuvre.alt };
}
