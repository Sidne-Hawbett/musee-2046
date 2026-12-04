import { useRef } from 'react';
import { trouverOeuvre, useMusee } from '../../stores/musee.js';
import CarteOeuvre from '../CarteOeuvre.jsx';
import Icone from '../Icone.jsx';

// Un dossier rouvert : le souvenir du Voyageur, puis les œuvres qu'il gardait, en rail
// horizontal avec deux flèches, comme « Toutes les œuvres de la salle » dans les salles.
export default function Dossier({ n, dossier }) {
  const tout = useMusee((s) => s.oeuvres);
  const rail = useRef(null);
  const oeuvres = (dossier.oeuvres || []).map((id) => trouverOeuvre(tout, id)).filter(Boolean);
  const idTitre = `dossier-${n}`;
  // Le défilement suit « scroll-behavior » du CSS : fluide, ou instantané en mouvement réduit.
  const defiler = (sens) => rail.current?.scrollBy({ left: sens * rail.current.clientWidth * 0.8 });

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
          <div className="cyber-rail-tete">
            <p className="discret">
              {oeuvres.length} œuvre{oeuvres.length > 1 ? 's' : ''} retrouvée{oeuvres.length > 1 ? 's' : ''} dans ce coffre.
            </p>
            {oeuvres.length > 1 && (
              <div className="cyber-rail-fleches">
                <button type="button" className="cyber-rond" onClick={() => defiler(-1)} aria-label={`Œuvres précédentes du coffre ${n}`}>
                  <Icone nom="gauche" taille={16} />
                </button>
                <button type="button" className="cyber-rond" onClick={() => defiler(1)} aria-label={`Œuvres suivantes du coffre ${n}`}>
                  <Icone nom="droite" taille={16} />
                </button>
              </div>
            )}
          </div>
          <ul ref={rail} className="cyber-rail" aria-label={`Œuvres du coffre ${n}`}>
            {oeuvres.map((o) => <li key={o.id}><CarteOeuvre oeuvre={o} niveau={4} /></li>)}
          </ul>
        </>
      )}
    </section>
  );
}
