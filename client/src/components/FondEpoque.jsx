import { useEffect, useRef, useState } from 'react';
import { useEpoqueCourante } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { signalerPhotoAbsente, useDecor } from '../utils/photo.js';

const DUREE_FONDU = 600; // ms, comme dans styles/fonds.css

/*
 * Photo de fond de l'époque, plein écran et purement décorative. Seule celle de l'époque en
 * cours est téléchargée ; la précédente reste affichée jusqu'à ce que la nouvelle soit prête,
 * puis les deux se croisent. Sans photo, il ne reste que la couleur de l'époque.
 */
export default function FondEpoque() {
  const src = useDecor(useEpoqueCourante());
  const reduit = useReglages(mouvementReduitEffectif);
  const [couches, setCouches] = useState([]);
  const numero = useRef(0);

  useEffect(() => {
    let annule = false;
    const poser = (adresse) => {
      numero.current += 1;
      const cle = numero.current;
      setCouches((c) => ((c.at(-1)?.src ?? null) === adresse ? c : [...c.slice(-1), { src: adresse, cle }]));
    };
    if (!src) {
      poser(null);
      return undefined;
    }
    const image = new Image();
    image.onload = () => !annule && poser(src);
    image.onerror = () => {
      if (annule) return;
      signalerPhotoAbsente(src);
      poser(null);
    };
    image.src = src;
    return () => { annule = true; };
  }, [src]);

  // La couche remplacée disparaît à la fin du fondu (tout de suite en mouvement réduit).
  useEffect(() => {
    if (couches.length < 2) return undefined;
    const t = setTimeout(() => setCouches((c) => c.slice(-1)), reduit ? 0 : DUREE_FONDU);
    return () => clearTimeout(t);
  }, [couches, reduit]);

  // Le héros de l'accueil et les surtitres s'adaptent quand une photo est là.
  const affichee = couches.at(-1)?.src ?? null;
  useEffect(() => {
    if (!affichee) return undefined;
    const html = document.documentElement;
    html.classList.add('avec-fond');
    html.style.setProperty('--fond-photo', `url("${affichee}")`);
    return () => {
      html.classList.remove('avec-fond');
      html.style.removeProperty('--fond-photo');
    };
  }, [affichee]);

  return (
    <div className="fond-epoque" aria-hidden="true">
      {couches.map((c, i) => c.src && (
        <div
          key={c.cle}
          className={`fond-couche${i < couches.length - 1 ? ' fond-couche-sort' : ''}`}
          style={{ '--image': `url("${c.src}")` }}
        />
      ))}
    </div>
  );
}
