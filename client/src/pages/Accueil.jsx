import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { anneesTexte, useEpoqueCourante } from '../stores/epoque.js';
import { useTitre } from '../hooks/useTitre.js';
import FondEpoque from '../components/FondEpoque.jsx';
import AnneesGeantes from '../components/AnneesGeantes.jsx';
import CreditFond from '../components/CreditFond.jsx';
import TuilesSalles from '../components/TuilesSalles.jsx';
import LectureAudio from '../components/LectureAudio.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import Icone from '../components/Icone.jsx';

// L'ancre de chaque époque dans la collection.
const ancreDe = (e) => (e.debut == null ? 'jamais' : e.comprimee ? 'origines' : e.debut);

/*
 * La ligne du temps en trois parties, calée sur les six époques : les origines en pointillé
 * (1796–2005, comprimées), un point par œuvre de 2006 à 2046, puis « hors du temps » qui
 * s'efface. Décorative : les liens des époques disent la même chose.
 */
function LigneDuTemps({ epoques, oeuvres }) {
  const datees = epoques.filter((e) => e.debut != null && !e.comprimee);
  const place = (e, annee) => `${((annee - e.debut + 0.5) / (e.fin - e.debut + 1)) * 100}%`;
  return (
    <div className="ligne-temps" aria-hidden="true">
      <span className="ligne-origines" />
      <div className="ligne-annees">
        {datees.map((e) => (
          <span key={e.id}>
            {oeuvres.filter((o) => o.annee >= e.debut && o.annee <= e.fin).map((o) => (
              <span key={o.id} className="ligne-point" style={{ left: place(e, o.annee) }} />
            ))}
            {2026 >= e.debut && 2026 <= e.fin && (
              <span className="ligne-aujourdhui" style={{ left: place(e, 2026) }}><span>aujourd'hui</span></span>
            )}
          </span>
        ))}
      </div>
      <span className="ligne-hors" />
    </div>
  );
}

function Temps() {
  const epoques = useMusee((s) => s.epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  return (
    <section className="section" aria-labelledby="titre-temps">
      <h2 id="titre-temps" className="annees-affiche">Des origines à 2046</h2>
      <p className="annees-sous-titre">1796 · 2006&nbsp;→&nbsp;2046 · hors&nbsp;du&nbsp;temps</p>
      <LigneDuTemps epoques={epoques} oeuvres={oeuvres} />
      <ul className="epoques-liste" aria-label="Les époques dans la collection">
        {epoques.map((e) => (
          <li key={e.id}>
            <Link to={`/frise#annee-${ancreDe(e)}`}>
              <strong>{e.nom}</strong>
              <span>{anneesTexte(e)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/frise" className="lien-fleche">Voir la frise <Icone nom="fleche" taille={18} /></Link>
    </section>
  );
}

export default function Accueil() {
  useTitre('Accueil');
  const etat = useMusee((s) => s.etat);
  const recit = useMusee((s) => s.recit);
  const epoque = useEpoqueCourante();
  const { nombre, complete } = useProgression();
  // Le mot de la fin du Voyageur remplace l'intro quand tous les souvenirs sont restaurés.
  const segments = complete && recit.fin ? [recit.fin] : recit.intro;
  const citation = complete ? recit.fin : recit.intro[2] ?? recit.intro[0];
  const pret = etat === 'pret';

  return (
    <>
      <section aria-labelledby="titre-accueil">
        <div className="affiche-photo affiche-epoque">
          <FondEpoque />
          <AnneesGeantes />
          <CreditFond epoque={epoque} />
        </div>
        <div className="conteneur affiche-texte">
          <h1 id="titre-accueil">Quarante ans de réussites humaines</h1>
          <div>
            <p className="chapeau">Visitez-les avant que nos souvenirs du futur ne s'effacent.</p>
            <p className="affiche-actions">
              <Link to="/visite" className="bouton bouton-principal">Entrer dans le musée</Link>
              <Link to="/visite" className="lien-fleche">Voyager dans le temps <Icone nom="fleche" taille={18} /></Link>
            </p>
          </div>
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

      {citation && (
        <section className="bande" aria-labelledby="titre-recit">
          <div className="conteneur">
            <h2 id="titre-recit" className="surtitre">Le Voyageur raconte</h2>
            <blockquote className="grande-citation"><p>« {citation} »</p></blockquote>
            <LectureAudio segments={segments} libelle="Écouter le récit" />
          </div>
        </section>
      )}

      <div className="conteneur page">
        <Temps />
      </div>
    </>
  );
}
