import { useState } from 'react';
import { trouverOeuvre, useMusee } from '../../stores/musee.js';
import CarteOeuvre from '../CarteOeuvre.jsx';

const APERCU = 6;

// Un dossier rouvert : le souvenir du Voyageur et les œuvres qu'il gardait.
export default function Dossier({ n, dossier }) {
  const tout = useMusee((s) => s.oeuvres);
  const [toutes, setToutes] = useState(false);
  const oeuvres = (dossier.oeuvres || []).map((id) => trouverOeuvre(tout, id)).filter(Boolean);
  const visibles = toutes ? oeuvres : oeuvres.slice(0, APERCU);
  const idTitre = `dossier-${n}`;

  return (
    <section className="cyber-dossier" aria-labelledby={idTitre}>
      <p className="surtitre">Coffre {n} · dossier restauré</p>
      <h3 id={idTitre} tabIndex={-1}>{dossier.titre}</h3>
      <blockquote className="cyber-souvenir">
        <p>{dossier.souvenir}</p>
        <footer>Le Voyageur</footer>
      </blockquote>

      {dossier.fragment && (
        <p className="cyber-dossier-fragment">
          Fragment de la signature du pirate : <strong>{dossier.fragment.piece}</strong>
        </p>
      )}

      {dossier.reflexe && (
        <aside className="cyber-reflexe" aria-labelledby={`${idTitre}-reflexe`}>
          <p className="cyber-reflexe-surtitre">Le réflexe de défense</p>
          <p id={`${idTitre}-reflexe`} className="cyber-reflexe-titre">{dossier.reflexe.titre}</p>
          <p>{dossier.reflexe.texte}</p>
        </aside>
      )}

      {oeuvres.length > 0 && (
        <>
          <p className="discret">
            {oeuvres.length} œuvre{oeuvres.length > 1 ? 's' : ''} retrouvée{oeuvres.length > 1 ? 's' : ''} dans ce coffre.
          </p>
          <ul className="grille-cartes cyber-cartes">
            {visibles.map((o) => <li key={o.id}><CarteOeuvre oeuvre={o} niveau={4} /></li>)}
          </ul>
          {oeuvres.length > APERCU && (
            <button type="button" className="bouton cyber-plus" aria-expanded={toutes} onClick={() => setToutes(!toutes)}>
              {toutes ? 'Montrer moins d\'œuvres' : `Voir les ${oeuvres.length} œuvres`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
