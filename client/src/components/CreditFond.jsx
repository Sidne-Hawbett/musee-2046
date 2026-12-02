import { useEffect, useId, useRef, useState } from 'react';
import { aUnCredit, useDecor } from '../utils/photo.js';
import { LigneCredit } from './CreditPhoto.jsx';

/*
 * Petit bouton « ⓘ Photo » dans un coin : les crédits des photos de décor affichées.
 * Rien s'il n'y a pas de photo, ou rien à créditer.
 */
export default function CreditFond({ epoque, salle, variante = 'page' }) {
  const fondEpoque = useDecor(epoque);
  const fondSalle = useDecor(salle);
  const credits = [
    fondSalle && aUnCredit(salle) && { cle: 'salle', prefixe: `Salle ${salle.nom}`, image: salle.image },
    fondEpoque && aUnCredit(epoque) && { cle: 'epoque', prefixe: epoque.nom, image: epoque.image },
  ].filter(Boolean);
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef(null);
  const id = useId();
  const sujet = credits.map((c) => c.prefixe).join('|');

  useEffect(() => setOuvert(false), [sujet]);

  if (!credits.length) return null;

  function touche(e) {
    if (e.key !== 'Escape' || !ouvert) return;
    e.preventDefault();
    e.stopPropagation(); // dans la visite, Échap ne doit refermer que ce volet
    setOuvert(false);
    bouton.current.focus();
  }

  return (
    <div className={`credit-fond credit-fond-${variante}`} onKeyDown={touche}>
      <div id={id} className="credit-fond-volet" hidden={!ouvert}>
        {credits.map((c) => <LigneCredit key={c.cle} image={c.image} prefixe={c.prefixe} />)}
      </div>
      <button ref={bouton} type="button" aria-expanded={ouvert} aria-controls={id} onClick={() => setOuvert((o) => !o)}>
        <span aria-hidden="true">ⓘ </span>Photo
        <span className="visuellement-cache"> de fond : crédits</span>
      </button>
    </div>
  );
}
