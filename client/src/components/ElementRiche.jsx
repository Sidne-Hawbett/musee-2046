import { anneeTexte, useSalle } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { useInterets } from '../stores/interets.js';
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
// « complet » ajoute la salle, la mise en avant (F15) et l'état dit aux lecteurs d'écran.
export function OeuvreRiche({ oeuvre, complet = false, ...props }) {
  const photo = usePhoto(oeuvre);
  const salle = useSalle(oeuvre.salle);
  const visitee = useEstVisitee(oeuvre.id);
  const effacement = useReglages(effacementActif);
  const pourVous = useInterets((s) => s.salles.includes(oeuvre.salle));
  const effacee = !visitee && effacement;
  const meta = [anneeTexte(oeuvre), complet && salle?.nom, complet && pourVous && 'Pour vous'].filter(Boolean).join(' · ');
  return (
    <ElementRiche
      image={photo?.src}
      cadrage={photo?.cadrage}
      teinte={salle?.couleur}
      marque={oeuvre.annee ?? '∅'}
      effacee={effacee}
      titre={complet ? (
        <>
          {oeuvre.titre}
          {effacee && <span className="visuellement-cache"> (souvenir à restaurer)</span>}
          {visitee && <span className="visuellement-cache"> (déjà visitée)</span>}
        </>
      ) : oeuvre.titre}
      meta={meta}
      metaDevant
      {...props}
    />
  );
}

// Une année de la frise : la photo de sa première œuvre, le millésime, le nombre d'œuvres.
export function AnneeRiche({ titre, oeuvres, ...props }) {
  const [premiere] = oeuvres;
  const photo = usePhoto(premiere);
  const salle = useSalle(premiere.salle);
  const visitee = useEstVisitee(premiere.id);
  const effacement = useReglages(effacementActif);
  return (
    <ElementRiche
      className="riche-compacte"
      image={photo?.src}
      cadrage={photo?.cadrage}
      teinte={salle?.couleur}
      marque={premiere.annee ? '' : '∅'}
      effacee={!visitee && effacement}
      titre={titre}
      meta={`${oeuvres.length} œuvre${oeuvres.length > 1 ? 's' : ''}`}
      {...props}
    />
  );
}

// Une salle : sa photo (ou son numéro), son nom.
export function SalleRiche({ salle, numero, ...props }) {
  const decor = useDecor(salle);
  return <ElementRiche image={decor} teinte={salle.couleur} marque={numero} titre={salle.nom} {...props} />;
}
