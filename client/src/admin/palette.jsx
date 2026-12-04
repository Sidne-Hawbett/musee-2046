// La palette (Ctrl+K) : aller à une page ou à une fiche en quelques lettres, au clavier.
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import { anneeTexte } from '../stores/musee.js';
import { normaliser } from './etat.js';
import { useAdmin } from './contexte.js';

const PAGES = [
  { vers: '/admin', nom: 'Tableau de bord', icone: 'tableau' },
  { vers: '/admin/oeuvres', nom: 'Œuvres', icone: 'cadre' },
  { vers: '/admin/oeuvres/nouvelle', nom: 'Ajouter une œuvre', icone: 'plus' },
  { vers: '/admin/salles', nom: 'Salles et époques', icone: 'salles' },
  { vers: '/admin/journal', nom: 'Journal', icone: 'journal' },
  { vers: '/admin/compte', nom: 'Mon compte', icone: 'personne' },
];
const MAXIMUM = 12;

export default function Palette({ ouverte, onFermer }) {
  const { contenu: { oeuvres, salles } } = useAdmin();
  const naviguer = useNavigate();
  const [saisie, setSaisie] = useState('');
  const [choix, setChoix] = useState(0);
  const dialogue = useRef(null);
  const liste = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!ouverte) {
      if (dialogue.current.open) dialogue.current.close();
      return;
    }
    setSaisie('');
    setChoix(0);
    if (!dialogue.current.open) dialogue.current.showModal();
  }, [ouverte]);

  const mots = normaliser(saisie).split(/\s+/).filter(Boolean);
  const convient = (texte) => mots.every((m) => normaliser(texte).includes(m));
  const resultats = [
    ...PAGES.filter((p) => convient(p.nom)).map((p) => ({ ...p, genre: 'Page' })),
    // Sans saisie, on ne propose que les pages.
    ...(mots.length ? [
      ...oeuvres.filter((o) => convient(`${o.titre} ${o.id} ${o.annee ?? ''}`))
        .map((o) => ({ vers: `/admin/oeuvres/${o.id}`, nom: o.titre, genre: anneeTexte(o), icone: 'cadre' })),
      ...salles.filter((s) => convient(s.nom)).map((s) => ({ vers: `/admin/salles/${s.id}`, nom: s.nom, genre: 'Salle', icone: 'salles' })),
    ] : []),
  ];
  const vus = resultats.slice(0, MAXIMUM);
  const actif = Math.min(choix, vus.length - 1);

  useEffect(() => {
    liste.current?.children[actif]?.scrollIntoView({ block: 'nearest' });
  }, [actif, saisie]);

  function aller(r) {
    onFermer();
    naviguer(r.vers);
  }

  function clavier(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (vus.length) setChoix((actif + (e.key === 'ArrowDown' ? 1 : vus.length - 1)) % vus.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (vus[actif]) aller(vus[actif]);
    }
  }

  let compte = `${resultats.length} résultat${resultats.length > 1 ? 's' : ''}`;
  if (resultats.length > MAXIMUM) compte += `, les ${MAXIMUM} premiers affichés`;

  return (
    <dialog
      ref={dialogue}
      className="dialogue bo-palette"
      aria-label="Rechercher dans l'administration"
      onClose={onFermer}
      onClick={(e) => e.target === dialogue.current && onFermer()}
    >
      <div className="bo-palette-champ">
        <Icone nom="recherche" />
        <input
          type="text"
          role="combobox"
          aria-label="Chercher une œuvre, une salle ou une page"
          aria-expanded={vus.length > 0}
          aria-controls={id}
          aria-activedescendant={vus[actif] ? `${id}-${actif}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          autoFocus
          placeholder="Œuvre, salle ou page…"
          value={saisie}
          onChange={(e) => { setSaisie(e.target.value); setChoix(0); }}
          onKeyDown={clavier}
        />
        <button type="button" className="bouton bouton-petit" onClick={onFermer}>Échap<span className="visuellement-cache"> : fermer</span></button>
      </div>
      <ul ref={liste} id={id} role="listbox" aria-label="Résultats">
        {ouverte && vus.map((r, i) => (
          <li key={r.vers} id={`${id}-${i}`} role="option" aria-selected={i === actif} onMouseMove={() => setChoix(i)} onClick={() => aller(r)}>
            <Icone nom={r.icone} />
            <span className="admin-ligne-nom">{r.nom}</span>
            <span className="admin-ligne-detail">{r.genre}</span>
          </li>
        ))}
      </ul>
      <p className="bo-palette-pied" role="status">{ouverte && (resultats.length ? compte : 'Aucun résultat.')}</p>
    </dialog>
  );
}
