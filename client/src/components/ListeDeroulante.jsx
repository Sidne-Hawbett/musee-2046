import { useEffect, useId, useRef, useState } from 'react';
import Icone from './Icone.jsx';

/*
 * Liste déroulante dessinée par le musée (le menu du système ne se laisse pas habiller).
 * Même rôle qu'un <select> : un bouton qui montre le choix, une liste qui s'ouvre dessous.
 * Clavier : Entrée, Espace ou flèches pour ouvrir ; flèches, Début, Fin et première lettre pour
 * se déplacer ; Entrée pour choisir ; Échap pour fermer.
 *
 * options : [{ valeur, texte }] ou des groupes [{ groupe, options: [{ valeur, texte }] }]
 */
export default function ListeDeroulante({ id, etiquette, valeur, onChange, options }) {
  const [ouverte, setOuverte] = useState(false);
  const [active, setActive] = useState(0);
  const bouton = useRef(null);
  const liste = useRef(null);
  const racine = useRef(null);
  const base = useId();

  // Les choix à plat, dans l'ordre, pour le clavier.
  const plats = options.flatMap((o) => (o.groupe ? o.options : [o]));
  const indexDe = (v) => Math.max(0, plats.findIndex((o) => o.valeur === v));
  const choisie = plats[indexDe(valeur)];
  const idOption = (i) => `${base}-option-${i}`;

  function ouvrir(index = indexDe(valeur)) {
    setActive(index);
    setOuverte(true);
  }
  function fermer(rendreFocus = true) {
    setOuverte(false);
    if (rendreFocus) bouton.current?.focus();
  }
  function choisir(i) {
    onChange(plats[i].valeur);
    fermer();
  }

  // La liste ouverte prend le focus ; l'option active reste visible.
  useEffect(() => {
    if (ouverte) liste.current?.focus({ preventScroll: true });
  }, [ouverte]);
  useEffect(() => {
    if (!ouverte) return;
    document.getElementById(idOption(active))?.scrollIntoView({ block: 'nearest' });
  });

  // Un clic ailleurs ferme la liste.
  useEffect(() => {
    if (!ouverte) return undefined;
    const dehors = (e) => { if (!racine.current?.contains(e.target)) fermer(false); };
    document.addEventListener('pointerdown', dehors);
    return () => document.removeEventListener('pointerdown', dehors);
  }, [ouverte]);

  function toucheBouton(e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      ouvrir();
    }
  }

  function toucheListe(e) {
    const dernier = plats.length - 1;
    const aller = (i) => { e.preventDefault(); setActive(Math.max(0, Math.min(dernier, i))); };
    switch (e.key) {
      case 'ArrowDown': return aller(active + 1);
      case 'ArrowUp': return aller(active - 1);
      case 'Home': return aller(0);
      case 'End': return aller(dernier);
      case 'PageDown': return aller(active + 5);
      case 'PageUp': return aller(active - 5);
      case 'Enter':
      case ' ':
        e.preventDefault();
        return choisir(active);
      case 'Escape':
        e.preventDefault();
        return fermer();
      case 'Tab':
        return fermer(false);
      default:
        if (e.key.length === 1) {
          const lettre = e.key.toLowerCase();
          const suivants = [...plats.slice(active + 1), ...plats.slice(0, active + 1)];
          const trouve = suivants.find((o) => o.texte.toLowerCase().startsWith(lettre));
          if (trouve) setActive(plats.indexOf(trouve));
        }
        return undefined;
    }
  }

  let compteur = -1;
  const option = (o) => {
    compteur += 1;
    const i = compteur;
    const selection = o.valeur === valeur;
    return (
      <li
        key={o.valeur || 'tout'}
        id={idOption(i)}
        role="option"
        aria-selected={selection}
        className={`deroule-option${i === active ? ' deroule-active' : ''}`}
        onPointerMove={() => setActive(i)}
        onClick={() => choisir(i)}
      >
        <span className="deroule-coche" aria-hidden="true">{selection && <Icone nom="coche" taille={16} />}</span>
        {o.texte}
      </li>
    );
  };

  return (
    <div className={`deroule${ouverte ? ' deroule-ouverte' : ''}`} ref={racine}>
      <button
        ref={bouton}
        id={id}
        type="button"
        className="deroule-bouton"
        aria-haspopup="listbox"
        aria-expanded={ouverte}
        aria-controls={`${base}-liste`}
        aria-labelledby={`${id}-etiquette ${id}`}
        onClick={() => (ouverte ? fermer() : ouvrir())}
        onKeyDown={toucheBouton}
      >
        <span className="deroule-valeur">{choisie?.texte}</span>
        <span className="deroule-fleche" aria-hidden="true" />
      </button>
      {ouverte && (
        <ul
          ref={liste}
          id={`${base}-liste`}
          className="deroule-liste"
          role="listbox"
          tabIndex={-1}
          aria-label={etiquette}
          aria-activedescendant={idOption(active)}
          onKeyDown={toucheListe}
        >
          {options.map((o) => (o.groupe ? (
            <li key={o.groupe} role="presentation" className="deroule-groupe">
              <span className="deroule-groupe-titre" aria-hidden="true">{o.groupe}</span>
              <ul role="group" aria-label={o.groupe}>{o.options.map(option)}</ul>
            </li>
          ) : option(o)))}
        </ul>
      )}
    </div>
  );
}
