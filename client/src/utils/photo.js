import { useEffect } from 'react';
import { create } from 'zustand';
import { contrasteEffectif, useReglages } from '../stores/reglages.js';

// Photos des œuvres : fichiers libres de droits dans client/public/images/oeuvres/.
// Si un fichier manque, une tuile unie le remplace, sans crédit ni texte de photo.
const useAbsentes = create(() => ({ adresses: new Set() }));

export const signalerPhotoAbsente = (src) =>
  useAbsentes.setState((s) => ({ adresses: new Set(s.adresses).add(src) }));

// On ne garde que le nom du fichier : il se remplace en déposant un fichier du même nom.
function adresse(oeuvre) {
  const nom = (oeuvre.image.fichier || `${oeuvre.id}.jpg`).split(/[\\/]/).pop();
  return `/images/oeuvres/${encodeURIComponent(nom)}`;
}

// Photo d'une salle ou d'une époque (champ « photo » ajouté par l'API quand le fichier existe).
// Image de contenu : elle reste en contraste élevé, sans retouche et cernée de blanc.
export function useDecor(element) {
  const src = element?.photo ?? null;
  const absente = useAbsentes((s) => s.adresses.has(src));
  // Une image de fond ne signale pas son échec : on le vérifie, pour montrer la tuile.
  useEffect(() => {
    if (!src || absente) return;
    const essai = new Image();
    essai.onerror = () => signalerPhotoAbsente(src);
    essai.src = src;
  }, [src, absente]);
  return absente ? null : src;
}

// Photo de fond, derrière du texte (l'époque, à l'accueil) : retirée en contraste élevé, où
// elle n'est ni affichée ni téléchargée.
export function useFond(element) {
  const contraste = useReglages(contrasteEffectif);
  const src = useDecor(element);
  return contraste ? null : src;
}

// Un décor a un crédit à montrer s'il est affiché et que son auteur ou sa licence sont connus.
export const aUnCredit = (element) => Boolean(element?.image?.credit || element?.image?.licence);

// Texte de remplacement de la tuile. Le « alt » d'une photo la décrit : si le fichier manque,
// on ne prête pas cette description à la tuile.
export const altSansPhoto = (oeuvre) => `Photo indisponible pour « ${oeuvre.titre} ».`;

// Photo de fond commune (public/images/fond-site.jpg) : la licence CC BY-SA impose de citer l'auteur.
export const FOND_SITE = {
  nom: 'Fond du site',
  photo: '/images/fond-site.jpg',
  image: {
    credit: 'PattayaPatrol (image redimensionnée)',
    licence: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:DSC_6211_Crowd_member_holding_up_a_phone_to_capture_a_nighttime_waterfront_light_display_with_colorful_bokeh_lights_reflecting_on_the_water.jpg',
  },
};

export function usePhoto(oeuvre) {
  const src = oeuvre?.image ? adresse(oeuvre) : null;
  const absente = useAbsentes((s) => s.adresses.has(src));
  if (!src || absente) return null;
  return { ...oeuvre.image, src, alt: oeuvre.image.alt || oeuvre.alt };
}
