import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Photos servies directement depuis le dossier source (voir index.js).
// MUSEE_IMAGES permet aux tests d'écrire dans un dossier à part.
export const PHOTOS = process.env.MUSEE_IMAGES || fileURLToPath(new URL('../client/public/images/', import.meta.url));

// Décors (époques et salles) : « photo » n'est renvoyée que si le fichier existe, vérifié à
// chaque requête. Déposer ou remplacer un fichier suffit donc, sans recompiler ni redémarrer.
export const avecPhoto = (dossier) => (element) => {
  const nom = path.basename(element.image?.fichier || `${element.id}.jpg`);
  if (!existsSync(path.join(PHOTOS, dossier, nom))) return element;
  return { ...element, photo: `/images/${dossier}/${encodeURIComponent(nom)}` };
};
