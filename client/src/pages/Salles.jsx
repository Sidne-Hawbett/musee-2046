import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { useTitre } from '../hooks/useTitre.js';
import TuilesSalles from '../components/TuilesSalles.jsx';
import Interets from '../components/Interets.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import Icone from '../components/Icone.jsx';

export default function Salles() {
  useTitre('Les salles');
  const etat = useMusee((s) => s.etat);
  const { nombre } = useProgression();

  return (
    <div className="conteneur page">
      <div className="section-titre">
        <h1>Les salles</h1>
        {nombre > 0 && <JaugeMemoire />}
      </div>

      {etat !== 'pret' ? (
        <p className="etat-chargement" role="status">Chargement des salles…</p>
      ) : (
        <>
          <TuilesSalles niveau={2} />
          <Interets />
        </>
      )}

      <p className="section actions">
        <Link to="/frise" className="lien-fleche">La frise 2006–2046 <Icone nom="fleche" taille={18} /></Link>
        <Link to="/coup-de-coeur" className="lien-fleche">Coup de cœur du public <Icone nom="fleche" taille={18} /></Link>
      </p>
    </div>
  );
}
