import { useState } from 'react';
import { useEreDe } from '../stores/epoque.js';
import { altSansPhoto, signalerPhotoAbsente, usePhoto } from '../utils/photo.js';

// Photo manquante : une tuile unie cernée de blanc, avec un grand repère (l'année d'une œuvre,
// le numéro d'une salle). Jamais un cadre gris vide.
export function Absente({ marque, libelle }) {
  return (
    <span className="planche-absente" {...(libelle ? { role: 'img', 'aria-label': libelle } : { 'aria-hidden': true })}>
      <span aria-hidden="true">{marque}</span>
    </span>
  );
}

// Planche d'une œuvre : sa photo en format fixe 4/3, sans rien d'écrit par-dessus. En attendant
// la photo, la réserve prend la teinte de la salle, puis l'image apparaît en fondu.
// « effacee » met uniquement l'image en sépia avec du grain ; le texte ne change pas.
// « restauration » rejoue une fois le retour des couleurs.
export default function Planche({ oeuvre, couleur, effacee = false, restauration = false, decorative = false }) {
  const photo = usePhoto(oeuvre);
  const ere = useEreDe(oeuvre);
  const [chargee, setChargee] = useState(null);
  const classes = ['planche', !photo && 'planche-vide', photo && effacee && 'planche-effacee', photo && restauration && 'planche-restauration']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} data-ere={ere} style={couleur ? { '--teinte': couleur } : undefined}>
      {photo ? (
        <img
          // Déjà en mémoire : pas d'attente à montrer.
          ref={(img) => img?.complete && img.naturalWidth && chargee !== photo.src && setChargee(photo.src)}
          className={`planche-dessin planche-photo${chargee === photo.src ? ' planche-chargee' : ''}`}
          src={photo.src}
          alt={decorative ? '' : photo.alt}
          style={photo.cadrage ? { objectPosition: photo.cadrage } : undefined}
          width={800}
          height={600}
          loading="lazy"
          decoding="async"
          draggable="false"
          onLoad={() => setChargee(photo.src)}
          onError={() => signalerPhotoAbsente(photo.src)}
        />
      ) : (
        <Absente marque={oeuvre.annee ?? 'Jamais'} libelle={decorative ? undefined : altSansPhoto(oeuvre)} />
      )}
      {photo && (effacee || restauration) && <span className="planche-grain" aria-hidden="true" />}
    </span>
  );
}
