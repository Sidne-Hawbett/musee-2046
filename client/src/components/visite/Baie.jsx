import { anneeTexte } from '../../stores/musee.js';
import Planche, { Absente } from '../Planche.jsx';
import { useEreDe } from '../../stores/epoque.js';
import { useMusee } from '../../stores/musee.js';
import { altSansPhoto, useDecor, usePhoto } from '../../utils/photo.js';

// Éléments de la galerie cinétique : fond atmosphérique de la salle + trame architecturale.

export function Decor({ salle }) {
  const decor = useDecor(salle);
  return (
    <div className="decor" aria-hidden="true">
      <div className="ambiance-decor" />
      {decor && (
        <div
          className="decor-fond-salle"
          style={{ '--image': `url("${decor}")`, '--teinte': salle?.couleur }}
        />
      )}
      <div className="decor-rayon" />
      <div className="decor-voile" />
      <div className="decor-lignes" />
    </div>
  );
}

// Baie 0 : l'entrée de la salle — posée sur le cylindre comme première toile.
export function BaieEntree({ salle, active, nbOeuvres, position = 0, proche = true }) {
  const decor = useDecor(salle);
  const numero = useMusee((s) => s.salles.indexOf(salle) + 1);
  if (!proche) return null;
  return (
    <div className={`baie baie-entree${active ? ' baie-active' : ''}`} style={{ '--pos': position }} aria-hidden="true">
      <div className="entree-carte" style={{ '--teinte': salle.couleur }}>
        {decor
          ? <div className="baie-decor" style={{ '--image': `url("${decor}")` }}><div className="baie-decor-image" /></div>
          : <div className="baie-decor baie-decor-vide" style={{ '--teinte': salle.couleur }}><Absente marque={numero} /></div>}
        <div className="entree-voile" />
        <div className="entree-texte">
          <span className="entree-numero">Salle 0{numero} · {nbOeuvres} œuvres</span>
          <p className="peint-nom">{salle.nom}</p>
        </div>
      </div>
    </div>
  );
}

// Une baie par œuvre sur l'arc cylindrique 3D.
export function BaieOeuvre({ oeuvre, couleur, position, ecart = 0, active, proche = true, effacee, restauration, libelle, interactive, onCadre, onFocusCadre }) {
  const photo = usePhoto(oeuvre);
  const ere = useEreDe(oeuvre);
  if (!proche) return null;

  return (
    <div className={`baie baie-oeuvre${active ? ' baie-active' : ''}`} style={{ '--pos': position, '--ecart': ecart }}>
      <button
        type="button"
        className="cadre"
        data-position={position}
        style={{ '--teinte': couleur }}
        aria-label={libelle ?? `${oeuvre.titre}, ${anneeTexte(oeuvre)}`}
        aria-current={active ? 'true' : undefined}
        aria-describedby={`desc-${oeuvre.id}`}
        disabled={!interactive}
        onClick={onCadre}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && onFocusCadre()}
      >
        <span className="cadre-media">
          <Planche oeuvre={oeuvre} couleur={couleur} effacee={effacee} restauration={restauration} decorative />
        </span>
        <span className="cadre-cartel" aria-hidden="true">
          <span className="cadre-titre">{oeuvre.titre}</span>
          <span className="cadre-annee">{anneeTexte(oeuvre)}</span>
        </span>
      </button>
      <span id={`desc-${oeuvre.id}`} hidden>{photo?.alt ?? altSansPhoto(oeuvre)}</span>
    </div>
  );
}
