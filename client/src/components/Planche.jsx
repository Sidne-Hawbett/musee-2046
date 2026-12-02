import { createElement, useMemo } from 'react';
import { composer, HAUTEUR, LARGEUR } from '../utils/art.js';

// Planche d'une œuvre : composition SVG générée + millésime en grands chiffres.
// « effacee » floute uniquement le dessin ; le millésime et tout le texte restent nets.
// « restauration » rejoue une fois le passage du flou au net.
export default function Planche({ oeuvre, couleur, effacee = false, restauration = false, decorative = false, sansAnnee = false }) {
  const { motif, formes } = useMemo(() => composer(oeuvre, couleur), [oeuvre, couleur]);
  const classes = ['planche', effacee && 'planche-effacee', restauration && 'planche-restauration']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} data-motif={motif}>
      <svg
        className="planche-dessin"
        viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': oeuvre.alt })}
      >
        {formes.map(([balise, attributs], i) => createElement(balise, { key: i, ...attributs }))}
      </svg>
      {!sansAnnee && <span className="planche-annee" aria-hidden="true">{oeuvre.annee ?? '∅'}</span>}
    </span>
  );
}
