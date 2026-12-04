import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { anneesTexte, dansEpoque, useEpoque } from '../stores/epoque.js';
import { useMusee } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import { OeuvreRiche } from '../components/ElementRiche.jsx';
import ListeDeroulante from '../components/ListeDeroulante.jsx';

// Recherche insensible à la casse et aux accents
const normaliser = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PERIODES = {
  reel: (o) => o.type === 'reel',
  futur: (o) => o.type === 'futur',
  jamais: (o) => o.type === 'jamais',
};

// « Hors du temps » correspond au filtre « Jamais réalisé » ; les autres époques à leur plage.
const periodeDe = (id) => (id === 'hors-du-temps' ? 'jamais' : id);

export default function Recherche() {
  useTitre('Rechercher une œuvre');
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const [requete, setRequete] = useState('');
  const [salle, setSalle] = useState('');
  const epoques = useMusee((s) => s.epoques);
  const datees = epoques.filter((e) => e.debut != null);
  // Le cadran du temps préremplit la période ; le visiteur reste libre de la changer.
  const [periode, setPeriode] = useState(() => {
    const { choisie, id } = useEpoque.getState();
    return choisie ? periodeDe(id) : '';
  });
  const version = useEpoque((s) => s.version);
  const versionVue = useRef(version);
  useEffect(() => {
    if (versionVue.current === version) return;
    versionVue.current = version;
    setPeriode(periodeDe(useEpoque.getState().id));
  }, [version]);

  const q = normaliser(requete.trim());
  const resultats = oeuvres.filter((o) => {
    if (salle && o.salle !== salle) return false;
    if (periode) {
      const epoque = datees.find((e) => e.id === periode);
      if (PERIODES[periode] ? !PERIODES[periode](o) : epoque && !dansEpoque(o, epoque)) return false;
    }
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
      <h1>Rechercher une œuvre</h1>

      <form className="filtres" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="champ">
          <label htmlFor="q">Mot-clé</label>
          <input id="q" type="search" autoComplete="off" placeholder="Ex. : vaccin, Mars, fusion…" value={requete} onChange={(e) => setRequete(e.target.value)} />
        </div>
        <div className="champ">
          <span className="champ-etiquette" id="salle-etiquette">Salle</span>
          <ListeDeroulante
            id="salle"
            etiquette="Salle"
            valeur={salle}
            onChange={setSalle}
            options={[{ valeur: '', texte: 'Toutes les salles' }, ...salles.map((x) => ({ valeur: x.id, texte: x.nom }))]}
          />
        </div>
        <div className="champ">
          <span className="champ-etiquette" id="periode-etiquette">Période</span>
          <ListeDeroulante
            id="periode"
            etiquette="Période"
            valeur={periode}
            onChange={setPeriode}
            options={[
              { valeur: '', texte: 'Toutes les périodes' },
              {
                groupe: 'Par nature',
                options: [
                  { valeur: 'reel', texte: "Réel (jusqu'en 2026)" },
                  { valeur: 'futur', texte: 'Futur plausible (2026–2046)' },
                  { valeur: 'jamais', texte: 'Jamais réalisé' },
                ],
              },
              { groupe: 'Par époque', options: datees.map((e) => ({ valeur: e.id, texte: `${anneesTexte(e)} · ${e.nom}` })) },
            ]}
          />
        </div>
        <button type="button" className="bouton" onClick={effacer}>Effacer les filtres</button>
      </form>

      <p className="resultats-compte" role="status" aria-live="polite">
        {resultats.length} œuvre{s} trouvée{s}
      </p>

      <h2 className="visuellement-cache">Résultats</h2>
      {resultats.length > 0 ? (
        <ul className="liste-riche resultats">
          {resultats.map((o) => <li key={o.id}><OeuvreRiche oeuvre={o} complet comme={Link} to={`/oeuvres/${o.id}`} /></li>)}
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
