import { anneeTexte } from '../../stores/musee.js';
import Planche from '../Planche.jsx';
import { altSansPhoto, useDecor, usePhoto } from '../../utils/photo.js';

// Éléments du mur d'une galerie, partagés par la visite immersive et la miniature de l'accueil.

export function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <div className="decor-mur" />
      <div className="decor-lambris" />
      <div className="decor-sol" />
      <div className="decor-parquet"><div /></div>
    </div>
  );
}

const Eclairage = () => (
  <span className="eclairage" aria-hidden="true">
    <span className="eclairage-cone" />
    <span className="eclairage-halo" />
    <span className="eclairage-rampe" />
  </span>
);

// Baie 0 : le nom de la salle « peint » sur le mur. Décoratif : le texte réel est dans l'interface.
export function BaieEntree({ salle, numero, active }) {
  const decor = useDecor(salle);
  return (
    <div className={`baie baie-entree${active ? ' baie-active' : ''}`} aria-hidden="true">
      <Eclairage />
      {/* Posé sur l'éclairage : les faisceaux n'éclaircissent pas la photo sous le texte. */}
      {decor && <div className="baie-decor" style={{ '--image': `url("${decor}")` }} />}
      <div className="tableau">
        <p className="peint-numero">Salle {String(numero).padStart(2, '0')}</p>
        <p className="peint-nom">{salle.nom}</p>
        <p className="peint-sous-titre">{salle.sousTitre}</p>
      </div>
    </div>
  );
}

function Cadre({ oeuvre, couleur, effacee, restauration, decoratif }) {
  return (
    <span className="cadre-bois">
      <span className="cadre-passe">
        <Planche oeuvre={oeuvre} couleur={couleur} effacee={effacee} restauration={restauration} decorative={decoratif} />
      </span>
    </span>
  );
}

// Une baie par œuvre : cadre, passe-partout, planche et plaque en texte réel.
export function BaieOeuvre({ oeuvre, couleur, position, active, effacee, restauration, libelle, interactive, onCadre, onFocusCadre, statique }) {
  const photo = usePhoto(oeuvre);
  return (
    <div className={`baie${active ? ' baie-active' : ''}`}>
      <Eclairage />
      <span className="reflet" aria-hidden="true" />
      <div className="tableau">
        {statique ? (
          <span className="cadre">
            <Cadre oeuvre={oeuvre} couleur={couleur} effacee={effacee} decoratif />
          </span>
        ) : (
          <button
            type="button"
            className="cadre"
            data-position={position}
            aria-label={libelle}
            aria-current={active ? 'true' : undefined}
            aria-describedby={`desc-${oeuvre.id}`}
            disabled={!interactive}
            onClick={onCadre}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && onFocusCadre()}
          >
            <Cadre oeuvre={oeuvre} couleur={couleur} effacee={effacee} restauration={restauration} decoratif />
          </button>
        )}
        <p className="plaque">
          <span className="plaque-titre">{oeuvre.titre}</span>
          <span className="plaque-annee">{anneeTexte(oeuvre)}</span>
        </p>
        {!statique && <span id={`desc-${oeuvre.id}`} hidden>{photo?.alt ?? altSansPhoto(oeuvre)}</span>}
      </div>
    </div>
  );
}
