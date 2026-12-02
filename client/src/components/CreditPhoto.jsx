import { usePhoto } from '../utils/photo.js';

// « Photo : auteur · licence », avec un lien vers la source quand elle est connue.
export function LigneCredit({ image, prefixe = 'Photo', className = 'credit-photo' }) {
  const texte = [`${prefixe} : ${image.credit || 'auteur non précisé'}`, image.licence].filter(Boolean).join(' · ');

  return (
    <p className={className}>
      {/^https?:\/\//.test(image.source ?? '') ? (
        <a href={image.source} target="_blank" rel="noopener noreferrer">
          {texte}<span className="visuellement-cache"> (source, nouvel onglet)</span>
        </a>
      ) : texte}
    </p>
  );
}

// Ligne de crédit sous la photo d'une fiche. Rien à afficher pour une planche générée.
export default function CreditPhoto({ oeuvre }) {
  const photo = usePhoto(oeuvre);
  return photo ? <LigneCredit image={photo} /> : null;
}
