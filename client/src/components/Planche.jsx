import { createElement, useMemo } from 'react';
import { composer, HAUTEUR, LARGEUR } from '../utils/art.js';
import { altSansPhoto, signalerPhotoAbsente, usePhoto } from '../utils/photo.js';

// Planche d'une œuvre : sa photo si elle en a une, sinon une composition SVG générée ;
// dans les deux cas, le millésime en grands chiffres et un format fixe 4/3.
// « effacee » met uniquement l'image en sépia avec du grain ; le millésime et le texte ne
// changent pas. « restauration » rejoue une fois le retour des couleurs.
export default function Planche({ oeuvre, couleur, effacee = false, restauration = false, decorative = false, sansAnnee = false }) {
  const { motif, formes } = useMemo(() => composer(oeuvre, couleur), [oeuvre, couleur]);
  const photo = usePhoto(oeuvre);
  const classes = ['planche', effacee && 'planche-effacee', restauration && 'planche-restauration']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} data-motif={photo ? 'photo' : motif}>
      {photo ? (
        <img
          className="planche-dessin planche-photo"
          src={photo.src}
          alt={decorative ? '' : photo.alt}
          style={photo.cadrage ? { objectPosition: photo.cadrage } : undefined}
          width={LARGEUR}
          height={HAUTEUR}
          loading="lazy"
          decoding="async"
          draggable="false"
          onError={() => signalerPhotoAbsente(photo.src)}
        />
      ) : (
        <svg
          className="planche-dessin"
          viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
          preserveAspectRatio="xMidYMid slice"
          focusable="false"
          // Quand « alt » décrit une photo introuvable, la composition ne s'en réclame pas.
          {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': altSansPhoto(oeuvre) })}
        >
          {formes.map(([balise, attributs], i) => createElement(balise, { key: i, ...attributs }))}
        </svg>
      )}
      {(effacee || restauration) && <span className="planche-grain" aria-hidden="true" />}
      {!sansAnnee &&<span className="planche-annee" aria-hidden="true">{oeuvre.annee ?? '∅'}</span>}
    </span>
  );
}
