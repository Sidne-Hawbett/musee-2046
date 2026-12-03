import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { anneesTexte, regler, station, useEpoque, useEpoqueCourante } from '../stores/epoque.js';
import { useTitre } from '../hooks/useTitre.js';
import FondEpoque from '../components/FondEpoque.jsx';
import AnneesGeantes from '../components/AnneesGeantes.jsx';
import CreditFond from '../components/CreditFond.jsx';
import TuilesSalles from '../components/TuilesSalles.jsx';
import LectureAudio from '../components/LectureAudio.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import Icone from '../components/Icone.jsx';

function Temps() {
  const epoques = useMusee((s) => s.epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  const id = useEpoque((s) => s.id);
  return (
    <section className="section" aria-labelledby="titre-temps">
      <h2 id="titre-temps" className="annees-affiche">2006 → 2046</h2>
      <span className="apercu-frise" aria-hidden="true">
        {oeuvres.filter((o) => o.annee >= 2006).map((o) => (
          <span key={o.id} style={{ left: `${((o.annee - 2006) / 40) * 100}%` }} />
        ))}
      </span>
      <ul className="epoques-liste" aria-label="Choisir une époque">
        {epoques.map((e) => (
          <li key={e.id}>
            <button type="button" aria-pressed={e.id === id} onClick={() => regler(e, station(epoques, e))}>
              <strong>{e.nom}</strong>
              <span>{anneesTexte(e)}</span>
            </button>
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
