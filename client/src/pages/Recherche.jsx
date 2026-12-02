import { useState } from 'react';
import { useMusee } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';

// Recherche insensible à la casse et aux accents
const normaliser = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PERIODES = {
  reel: (o) => o.type === 'reel',
  futur: (o) => o.type === 'futur',
  jamais: (o) => o.type === 'jamais',
  '2006-2015': (o) => o.annee && o.annee >= 2006 && o.annee <= 2015,
  '2016-2026': (o) => o.annee && o.annee >= 2016 && o.annee <= 2026,
  '2027-2036': (o) => o.annee && o.annee >= 2027 && o.annee <= 2036,
  '2037-2046': (o) => o.annee && o.annee >= 2037 && o.annee <= 2046,
};

export default function Recherche() {
  useTitre('Rechercher une œuvre');
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const [requete, setRequete] = useState('');
  const [salle, setSalle] = useState('');
  const [periode, setPeriode] = useState('');

  const q = normaliser(requete.trim());
  const resultats = oeuvres.filter((o) => {
    if (salle && o.salle !== salle) return false;
    if (periode && !PERIODES[periode](o)) return false;
    if (!q) return true;
    const botte = normaliser(`${o.titre} ${o.texte} ${o.origine2026 || ''} ${o.annee || ''}`);
    return q.split(/\s+/).every((mot) => botte.includes(mot));
  });
  const s = resultats.length > 1 ? 's' : '';

  function effacer() {
    setRequete('');
    setSalle('');
    setPeriode('');
  }

  return (
    <div className="conteneur page">
      <p className="surtitre">La collection</p>
      <h1>Rechercher une œuvre</h1>

      <form className="filtres" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="champ">
          <label htmlFor="q">Mot-clé</label>
          <input id="q" type="search" autoComplete="off" placeholder="Ex. : vaccin, Mars, fusion…" value={requete} onChange={(e) => setRequete(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="salle">Salle</label>
          <select id="salle" value={salle} onChange={(e) => setSalle(e.target.value)}>
            <option value="">Toutes les salles</option>
            {salles.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </select>
        </div>
        <div className="champ">
          <label htmlFor="periode">Période</label>
          <select id="periode" value={periode} onChange={(e) => setPeriode(e.target.value)}>
            <option value="">Toutes les périodes</option>
            <optgroup label="Par nature">
              <option value="reel">Réel (2006–2026)</option>
              <option value="futur">Futur plausible (2026–2046)</option>
              <option value="jamais">Jamais réalisé</option>
            </optgroup>
            <optgroup label="Par décennie">
              <option value="2006-2015">2006–2015</option>
              <option value="2016-2026">2016–2026</option>
              <option value="2027-2036">2027–2036</option>
              <option value="2037-2046">2037–2046</option>
            </optgroup>
          </select>
        </div>
        <button type="button" className="bouton" onClick={effacer}>Effacer les filtres</button>
      </form>

      <p className="resultats-compte" role="status" aria-live="polite">
        {resultats.length} œuvre{s} trouvée{s}
      </p>

      <h2 className="visuellement-cache">Résultats</h2>
      {resultats.length > 0 ? (
        <ul className="grille-cartes">
          {resultats.map((o) => <li key={o.id}><CarteOeuvre oeuvre={o} /></li>)}
        </ul>
      ) : etat === 'pret' && (
        <p>
          Aucun souvenir ne correspond. Essayez un autre mot ou{' '}
          <button type="button" className="lien-bouton" onClick={effacer}>effacez les filtres</button>.
        </p>
      )}
    </div>
  );
}
