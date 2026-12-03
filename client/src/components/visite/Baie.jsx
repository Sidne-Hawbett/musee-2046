import { anneeTexte } from '../../stores/musee.js';
import Planche, { Absente } from '../Planche.jsx';
import { useEreDe } from '../../stores/epoque.js';
import { useMusee } from '../../stores/musee.js';
import { altSansPhoto, useDecor, usePhoto } from '../../utils/photo.js';

// Éléments de la galerie immersive : un mur nu, et les œuvres seules dessus.

export function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <div className="ambiance-decor" />
      <div className="decor-sol" />
      <div className="decor-parquet"><div /></div>
    </div>
  );
}

// Baie 0 : la photo de la salle et son nom en très grand. Décoratif : le texte réel est dans l'interface.
export function BaieEntree({ salle, active }) {
  const decor = useDecor(salle);
  const numero = useMusee((s) => s.salles.indexOf(salle) + 1);
  return (
    <div className={`baie baie-entree${active ? ' baie-active' : ''}`} aria-hidden="true">
      {decor
        ? <div className="baie-decor" style={{ '--image': `url("${decor}")` }}><div className="baie-decor-image" /></div>
        : <div className="baie-decor baie-decor-vide" style={{ '--teinte': salle.couleur }}><Absente marque={numero} /></div>}
      <div className="tableau">
        <p className="peint-nom">{salle.nom}</p>
        <p className="peint-sous-titre">{salle.sousTitre}</p>
      </div>
    </div>
  );
}

// Une baie par œuvre : l'image, sans cadre ni cartel (le titre est dans la barre du bas).
export function BaieOeuvre({ oeuvre, couleur, position, active, proche = true, effacee, restauration, libelle, interactive, onCadre, onFocusCadre }) {
  const photo = usePhoto(oeuvre);
  const ere = useEreDe(oeuvre);
  return (
    <div className={`baie${active ? ' baie-active' : ''}`}>
      <div className="tableau">
        <button
          type="button"
          className="cadre"
          data-position={position}
          aria-label={libelle ?? `${oeuvre.titre}, ${anneeTexte(oeuvre)}`}
          aria-current={active ? 'true' : undefined}
          aria-describedby={`desc-${oeuvre.id}`}
          disabled={!interactive}
          onClick={onCadre}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && onFocusCadre()}
        >
          {proche
            ? <Planche oeuvre={oeuvre} couleur={couleur} effacee={effacee} restauration={restauration} decorative />
            : <span className="planche" data-ere={ere} />}
        </button>
        <span id={`desc-${oeuvre.id}`} hidden>{photo?.alt ?? altSansPhoto(oeuvre)}</span>
      </div>
    </div>
  );
}
