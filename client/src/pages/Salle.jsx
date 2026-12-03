import { Link, useParams } from 'react-router-dom';
import { oeuvresDeSalle, useMusee, useSalle } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import { useDecor } from '../utils/photo.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';
import { Absente } from '../components/Planche.jsx';
import CreditFond from '../components/CreditFond.jsx';

export default function Salle() {
  const { id } = useParams();
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salle = useSalle(id);
  const decor = useDecor(salle);
  const numero = useMusee((s) => s.salles.indexOf(salle) + 1);
  useTitre(salle ? `Salle ${salle.nom}` : 'Salle');

  if (etat !== 'pret') return <p className="etat-chargement" role="status">Chargement de la salle…</p>;

  if (!salle) {
    return (
      <div className="conteneur page etroit">
        <h1>Salle introuvable</h1>
        <p>Cette salle n'existe pas. <Link to="/salles">Retour aux salles</Link></p>
      </div>
    );
  }

  return (
    <>
      <header className="affiche-salle">
        <div className="affiche-cadre">
          <div className="affiche-photo" style={{ '--teinte': salle.couleur }}>
            {decor
              ? <div className="affiche-image" style={{ '--image': `url("${decor}")` }} aria-hidden="true" />
              : <Absente marque={numero} />}
          </div>
          {/* Sur la photo ; en contraste élevé, dessous. */}
          <CreditFond salle={salle} />
        </div>
        <div className="conteneur affiche-texte">
          <nav className="fil-ariane" aria-label="Fil d'Ariane">
            <ol>
              <li><Link to="/salles">Salles</Link></li>
              <li aria-current="page">{salle.nom}</li>
            </ol>
          </nav>
          <h1>{salle.nom}</h1>
          <div>
            <p className="chapeau">{salle.sousTitre}</p>
            <Link to={`/visite/${salle.id}`} className="bouton bouton-principal">Entrer dans la salle</Link>
          </div>
        </div>
      </header>

      <div className="conteneur page">
        <h2 className="visuellement-cache">Œuvres de la salle</h2>
        <ul className="grille-cartes">
          {oeuvresDeSalle(oeuvres, salle.id).map((o) => (
            <li key={o.id}><CarteOeuvre oeuvre={o} /></li>
          ))}
        </ul>
        <p className="section chapeau">{salle.description}</p>
      </div>
    </>
  );
}
