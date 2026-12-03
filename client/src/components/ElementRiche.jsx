import { anneeTexte, useSalle } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { signalerPhotoAbsente, useDecor, usePhoto } from '../utils/photo.js';

/*
 * L'élément de liste du musée : une vignette carrée, un titre, une mention, parfois une jauge.
 * « comme » choisit la balise (lien, bouton). La vignette est décorative : le texte dit tout.
 */
export default function ElementRiche({
  comme: Balise = 'span', image, cadrage, teinte, marque, effacee = false,
  titre, meta, metaDevant = false, progres, courant = false, mention, className = '', ...reste
}) {
  const details = meta && <span className="riche-meta">{meta}</span>;
  return (
    <Balise className={`riche${courant ? ' riche-courant' : ''} ${className}`.trim()} {...reste}>
      <span className={`riche-vignette${effacee ? ' riche-effacee' : ''}`} style={teinte ? { '--teinte': teinte } : undefined} aria-hidden="true">
        {image
          ? <img src={image} alt="" width={56} height={56} loading="lazy" decoding="async" style={cadrage ? { objectPosition: cadrage } : undefined} onError={() => signalerPhotoAbsente(image)} />
          : <span className="riche-marque">{marque}</span>}
      </span>
      <span className="riche-texte">
        {metaDevant && details}
        <span className="riche-titre">{titre}</span>
        {!metaDevant && details}
        {progres !== undefined && (
          <span className="riche-jauge" aria-hidden="true"><span style={{ width: `${progres * 100}%` }} /></span>
        )}
        {mention && <span className="riche-mention">{mention}</span>}
      </span>
    </Balise>
  );
}

// Une œuvre : sa photo (en sépia tant qu'elle n'est pas visitée), son année, son titre.
export function OeuvreRiche({ oeuvre, ...props }) {
  const photo = usePhoto(oeuvre);
  const salle = useSalle(oeuvre.salle);
  const visitee = useEstVisitee(oeuvre.id);
  const effacement = useReglages(effacementActif);
  return (
    <ElementRiche
      image={photo?.src}
      cadrage={photo?.cadrage}
      teinte={salle?.couleur}
      marque={oeuvre.annee ?? '∅'}
      effacee={!visitee && effacement}
      titre={oeuvre.titre}
      meta={anneeTexte(oeuvre)}
      metaDevant
      {...props}
    />
  );
}

// Une salle : sa photo (ou son numéro), son nom.
export function SalleRiche({ salle, numero, ...props }) {
  const decor = useDecor(salle);
  return <ElementRiche image={decor} teinte={salle.couleur} marque={numero} titre={salle.nom} {...props} />;
}
