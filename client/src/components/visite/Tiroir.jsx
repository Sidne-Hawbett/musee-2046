import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import FicheOeuvre from '../FicheOeuvre.jsx';
import Icone from '../Icone.jsx';

// Tiroir de droite : la fiche de l'œuvre, ou la présentation de la salle à l'entrée.
// Un <dialog> modal natif : focus retenu, Échap ferme, focus rendu au bouton d'origine.
export default function Tiroir({ ouvert, onFermer, oeuvre, salle, commentaire }) {
  const dialogue = useRef(null);

  useEffect(() => {
    const d = dialogue.current;
    if (ouvert && !d.open) d.showModal();
    else if (!ouvert && d.open) d.close();
  }, [ouvert]);

  return (
    <dialog
      ref={dialogue}
      className="tiroir"
      aria-label={oeuvre ? `Fiche : ${oeuvre.titre}` : `Présentation de la salle ${salle.nom}`}
      onClose={onFermer}
      onClick={(e) => e.target === dialogue.current && onFermer()}
    >
      {ouvert && (
        <div className="tiroir-interieur">
          <div className="tiroir-entete">
            <button type="button" className="bouton bouton-petit" onClick={onFermer} autoFocus>
              Fermer <Icone nom="fermer" taille={16} />
            </button>
          </div>
          {oeuvre ? (
            <FicheOeuvre key={oeuvre.id} oeuvre={oeuvre} commentaire={commentaire} niveauTitre={2} avecPlanche />
          ) : (
            <div style={{ '--salle': salle.couleur }}>
              <p className="surtitre surtitre-salle">{salle.speciale ? 'Salle spéciale' : 'Salle thématique'}</p>
              <h2>{salle.nom}</h2>
              <p className="chapeau">{salle.sousTitre}</p>
              <p className="fiche-texte">{salle.description}</p>
              <p><Link to={`/salles/${salle.id}`}>Version texte de la salle</Link></p>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
