import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { useEpoqueCourante } from '../stores/epoque.js';
import { useTitre } from '../hooks/useTitre.js';
import FondEpoque from '../components/FondEpoque.jsx';
import AnneesGeantes from '../components/AnneesGeantes.jsx';
import CreditFond from '../components/CreditFond.jsx';
import { FOND_SITE } from '../utils/photo.js';
import TuilesSalles from '../components/TuilesSalles.jsx';
import RecitVoyageur from '../components/RecitVoyageur.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import GalerieAnnees from '../components/GalerieAnnees.jsx';
import Icone from '../components/Icone.jsx';

// Quarante et une années, de 2006 à 2046, en galerie de photos qui défile.
function Temps() {
  return (
    <section className="temps" aria-labelledby="titre-temps">
      <div className="conteneur temps-tete">
        <h2 id="titre-temps">De 2006 à 2046</h2>
        <p className="temps-sous-titre">Une année, une réussite : choisissez-en une pour la retrouver sur la frise.</p>
      </div>
      <GalerieAnnees />
      <div className="conteneur">
        <Link to="/frise" className="lien-fleche">Voir la frise <Icone nom="fleche" taille={18} /></Link>
      </div>
    </section>
  );
}

export default function Accueil() {
  useTitre('Accueil');
  const etat = useMusee((s) => s.etat);
  const epoque = useEpoqueCourante();
  const { nombre } = useProgression();
  const pret = etat === 'pret';

  return (
    <>
      {/* Grande affiche sombre : le titre est posé sur la photo de l'époque. */}
      <section aria-labelledby="titre-accueil" className="accueil-hero">
        <div className="affiche-photo affiche-epoque">
          <FondEpoque />
          <div className="conteneur accueil-hero-texte">
            <p className="accueil-surtitre">
              <span>Musée 2046</span>
              <span className="accueil-trait" aria-hidden="true" />
              <span>2006 · 2046</span>
            </p>
            <h1 id="titre-accueil">Quarante ans de réussites humaines</h1>
            <p className="chapeau">Visitez-les avant que nos souvenirs du futur ne s'effacent.</p>
            <p className="affiche-actions">
              <Link to="/visite" className="lien-entree">
                Entrer dans le musée <Icone nom="fleche" taille={18} />
              </Link>
            </p>
          </div>
          <AnneesGeantes />
          <CreditFond epoque={FOND_SITE} />
        </div>
      </section>

      {!pret && <p className="etat-chargement" role="status">Ouverture du musée…</p>}

      <div className="conteneur page accueil-suite">
        <section aria-labelledby="titre-salles">
          <div className="section-titre">
            <h2 id="titre-salles">Les salles</h2>
            {nombre > 0 ? <JaugeMemoire compacte /> : <p>Les images en sépia attendent votre visite.</p>}
          </div>
          <TuilesSalles />
        </section>
      </div>

      <RecitVoyageur />

      <Temps />
    </>
  );
}
