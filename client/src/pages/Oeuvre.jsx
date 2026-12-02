import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, oeuvresDeSalle, useMusee, useOeuvre, useSalle } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { useTitre } from '../hooks/useTitre.js';
import FicheOeuvre from '../components/FicheOeuvre.jsx';
import Planche from '../components/Planche.jsx';
import CreditPhoto from '../components/CreditPhoto.jsx';
import Icone from '../components/Icone.jsx';

function Page({ oeuvre }) {
  const salle = useSalle(oeuvre.salle);
  const oeuvres = useMusee((s) => s.oeuvres);
  const effacement = useReglages(effacementActif);
  // Première ouverture ? On le note avant de restaurer, pour animer la restauration.
  const [premiere] = useState(() => !useMemoire.getState().visitees.has(oeuvre.id));

  // Ouvrir une fiche restaure le souvenir.
  useEffect(() => {
    useMemoire.getState().visiter(oeuvre.id);
  }, [oeuvre.id]);

  // Œuvre précédente / suivante dans la même salle
  const liste = oeuvresDeSalle(oeuvres, oeuvre.salle);
  const i = liste.findIndex((o) => o.id === oeuvre.id);
  const precedente = liste[i - 1];
  const suivante = liste[i + 1];

  return (
    <div className="conteneur page" style={{ '--salle': salle?.couleur }}>
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <ol>
          <li><Link to="/">Accueil</Link></li>
          <li><Link to="/salles">Plan du musée</Link></li>
          {salle && <li><Link to={`/salles/${salle.id}`}>{salle.nom}</Link></li>}
          <li aria-current="page">{oeuvre.titre}</li>
        </ol>
      </nav>

      <div className="grille-12 oeuvre">
        <div className="oeuvre-visuel">
          <div className="fiche-planche">
            <Planche oeuvre={oeuvre} couleur={salle?.couleur} restauration={premiere && effacement} />
          </div>
          <CreditPhoto oeuvre={oeuvre} />
          <div className="oeuvre-cartel">
            <p>
              <span className="surtitre surtitre-salle">{salle?.nom} · {i + 1}/{liste.length}</span>
              <span className="cartel-annee">{anneeTexte(oeuvre)}</span> · {LIBELLES_TYPE[oeuvre.type]}
            </p>
            <Link to={`/visite/${oeuvre.salle}/${oeuvre.id}`} className="bouton bouton-principal">
              Voir dans la salle <Icone nom="fleche" taille={18} />
            </Link>
          </div>
        </div>
        <div className="oeuvre-texte">
          <FicheOeuvre oeuvre={oeuvre} />
        </div>
      </div>

      <nav className="voisines" aria-label="Œuvres de la même salle">
        {precedente ? (
          <Link to={`/oeuvres/${precedente.id}`}>
            <span className="surtitre"><Icone nom="gauche" taille={14} /> Précédente</span>
            {precedente.titre}
          </Link>
        ) : <span />}
        {suivante && (
          <Link to={`/oeuvres/${suivante.id}`} className="voisine-suivante">
            <span className="surtitre">Suivante <Icone nom="droite" taille={14} /></span>
            {suivante.titre}
          </Link>
        )}
      </nav>
    </div>
  );
}

export default function Oeuvre() {
  const { id } = useParams();
  const etat = useMusee((s) => s.etat);
  const oeuvre = useOeuvre(id);
  useTitre(oeuvre ? oeuvre.titre : 'Œuvre');

  if (etat !== 'pret') return <p className="etat-chargement" role="status">Restauration du souvenir…</p>;
  if (!oeuvre) {
    return (
      <div className="conteneur page etroit">
        <h1>Œuvre introuvable</h1>
        <p>Ce souvenir est introuvable. <Link to="/frise">Retour à la frise</Link></p>
      </div>
    );
  }
  return <Page key={oeuvre.id} oeuvre={oeuvre} />;
}
