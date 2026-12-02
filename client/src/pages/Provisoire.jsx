import { useMusee } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';
import FicheOeuvre from '../components/FicheOeuvre.jsx';

// Page temporaire : contrôle de la coquille et des composants partagés (phase 3).
export default function Provisoire() {
  const oeuvres = useMusee((s) => s.oeuvres);
  useTitre('Reconstruction');
  return (
    <div className="conteneur page">
      <p className="surtitre">Reconstruction en cours</p>
      <h1>Coquille et composants</h1>
      <ul className="grille-cartes">
        {oeuvres.slice(0, 4).map((o) => (
          <li key={o.id}><CarteOeuvre oeuvre={o} /></li>
        ))}
      </ul>
      {oeuvres[0] && (
        <div className="section etroit">
          <FicheOeuvre oeuvre={oeuvres[0]} niveauTitre={2} avecPlanche />
        </div>
      )}
    </div>
  );
}
