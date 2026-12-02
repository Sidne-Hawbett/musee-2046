import { Link } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, useSalle } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { useInterets } from '../stores/interets.js';
import Planche from './Planche.jsx';
import Icone from './Icone.jsx';

export default function CarteOeuvre({ oeuvre, niveau = 3 }) {
  const salle = useSalle(oeuvre.salle);
  const visitee = useEstVisitee(oeuvre.id);
  const effacement = useReglages(effacementActif);
  // Mise en avant (F15) : texte « Pour vous » + bordure, jamais la couleur seule.
  const pourVous = useInterets((s) => s.salles.includes(oeuvre.salle));
  // Seul le dessin d'une œuvre non visitée est en sépia ; titre et texte restent lisibles.
  const effacee = !visitee && effacement;
  const Titre = `h${niveau}`;

  return (
    <article className={`carte${pourVous ? ' carte-pour-vous' : ''}`} style={{ '--salle': salle?.couleur }}>
      <Planche oeuvre={oeuvre} couleur={salle?.couleur} effacee={effacee} decorative />
      <div className="cartel">
        <p className="surtitre surtitre-salle">{salle?.nom}</p>
        <Titre className="cartel-titre">
          <Link to={`/oeuvres/${oeuvre.id}`} className="carte-lien">
            {oeuvre.titre}
            {pourVous && <span className="visuellement-cache"> (dans vos centres d'intérêt)</span>}
            {effacee && <span className="visuellement-cache"> (souvenir à restaurer)</span>}
            {visitee && <span className="visuellement-cache"> (déjà visitée)</span>}
          </Link>
        </Titre>
        <p className="cartel-meta">
          <span className="cartel-annee">{anneeTexte(oeuvre)}</span>
          <span className="etiquette">{LIBELLES_TYPE[oeuvre.type]}</span>
        </p>
        <p className="cartel-etat" aria-hidden="true">
          {pourVous && <span>★ Pour vous</span>}
          {visitee ? (
            <span className="cartel-restaure"><Icone nom="coche" taille={15} /> Souvenir restauré</span>
          ) : (
            <span>{effacee ? 'Souvenir effacé' : 'À découvrir'}</span>
          )}
        </p>
      </div>
    </article>
  );
}
