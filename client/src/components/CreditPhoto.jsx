import { usePhoto } from '../utils/photo.js';

// Ligne de crédit sous la photo d'une fiche. Rien à afficher pour une planche générée.
export default function CreditPhoto({ oeuvre }) {
  const photo = usePhoto(oeuvre);
  if (!photo) return null;
  const texte = ['Photo : ' + (photo.credit || 'auteur non précisé'), photo.licence].filter(Boolean).join(' · ');

  return (
    <p className="credit-photo">
      {/^https?:\/\//.test(photo.source ?? '') ? (
        <a href={photo.source} target="_blank" rel="noopener noreferrer">
          {texte}<span className="visuellement-cache"> (source, nouvel onglet)</span>
        </a>
      ) : texte}
    </p>
  );
}
