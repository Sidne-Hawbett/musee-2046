import { Link, useParams } from 'react-router-dom';
import { oeuvresDeSalle, useMusee, useSalle } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import { useDecor } from '../utils/photo.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';

export default function Salle() {
  const { id } = useParams();
  const etat = useMusee((s) => s.etat);
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salle = useSalle(id);
  const decor = useDecor(salle);
  useTitre(salle ? `Salle ${salle.nom}` : 'Salle');

  if (etat !== 'pret') return <p className="etat-chargement" role="status">Chargement de la salle…</p>;

  if (!salle) {
    return (
      <div className="conteneur page etroit">
        <h1>Salle introuvable</h1>
        <p>Cette salle n'existe pas. <Link to="/salles">Retour au plan du musée</Link></p>
      </div>
    );
  }

  return (
    <>
      <header
        className={`bande-salle${decor ? ' bande-photo' : ''}`}
        style={{ '--salle': salle.couleur, ...(decor ? { '--image': `url("${decor}")` } : {}) }}
      >
        <div className="conteneur">
          <nav className="fil-ariane" aria-label="Fil d'Ariane">
            <ol>
              <li><Link to="/">Accueil</Link></li>
              <li><Link to="/salles">Plan du musée</Link></li>
              <li aria-current="page">{salle.nom}</li>
            </ol>
          </nav>
          <p className="surtitre">
            Salle {String(salles.indexOf(salle) + 1).padStart(2, '0')} · {salle.speciale ? 'Salle spéciale' : 'Salle thématique'}
          </p>
          <h1>{salle.nom}</h1>
          <p className="chapeau">{salle.description}</p>
          <Link to={`/visite/${salle.id}`} className="bouton bouton-principal">Entrer dans la salle</Link>
        </div>
      </header>

      <div className="conteneur page">
        <h2 className="visuellement-cache">Œuvres de la salle</h2>
        <ul className="grille-cartes">
          {oeuvresDeSalle(oeuvres, salle.id).map((o) => (
            <li key={o.id}><CarteOeuvre oeuvre={o} /></li>
          ))}
        </ul>
      </div>
    </>
  );
}
