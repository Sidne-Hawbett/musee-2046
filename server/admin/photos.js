// Photos envoyées depuis l'espace admin. Le nom du fichier vient de l'identifiant, jamais de
// l'envoi, et le format se lit dans le contenu.
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PHOTOS } from '../photos.js';
import { Refus } from './validation.js';

export const POIDS_MAX = 3 * 1024 * 1024;
const FORMATS = ['jpg', 'png', 'webp'];

function format(o) {
  if (o.length > 3 && o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return 'jpg';
  if (o.length > 8 && o.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (o.length > 12 && o.toString('latin1', 0, 4) === 'RIFF' && o.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

const refus = (message, statut = 400) => new Refus(message, statut, { fichier: message });

export function decoder(contenu) {
  if (typeof contenu !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(contenu)) throw refus('Fichier illisible.');
  const octets = Buffer.from(contenu, 'base64');
  if (octets.length > POIDS_MAX) throw refus('Photo trop lourde : 3 Mo au maximum.', 413);
  const extension = format(octets);
  if (!extension) throw refus('Seules les photos JPEG, PNG ou WebP sont acceptées.', 415);
  return { octets, extension };
}

// genre : « oeuvres », « salles » ou « epoques » ; id : déjà vérifié par validerId.
export function enregistrerPhoto(genre, id, { octets, extension }) {
  const dossier = path.join(PHOTOS, genre);
  mkdirSync(dossier, { recursive: true });
  const nom = `${id}.${extension}`;
  const provisoire = path.join(dossier, `.${nom}.envoi`);
  writeFileSync(provisoire, octets);
  renameSync(provisoire, path.join(dossier, nom));
  // L'ancienne photo du même élément, dans un autre format, ne sert plus.
  for (const autre of FORMATS.filter((f) => f !== extension)) rmSync(path.join(dossier, `${id}.${autre}`), { force: true });
  return nom;
}
