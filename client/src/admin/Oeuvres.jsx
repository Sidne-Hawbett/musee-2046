import { Link, useSearchParams } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { anneeTexte, LIBELLES_TYPE } from '../stores/musee.js';
import { dansEpoque } from '../stores/epoque.js';
import { Choix, Texte } from './formulaire.jsx';
import { useAdmin } from './contexte.js';

const normaliser = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function Oeuvres() {
  useTitre('Espace admin : œuvres');
  const { contenu: { oeuvres, salles, epoques } } = useAdmin();
  // Les filtres vivent dans l'adresse : on les retrouve en revenant d'une fiche.
  const [params, setParams] = useSearchParams();
  const filtre = (cle) => params.get(cle) ?? '';
  const choisir = (cle) => (valeur) => setParams((p) => {
    const suite = new URLSearchParams(p);
    if (valeur) suite.set(cle, valeur);
    else suite.delete(cle);
    return suite;
  }, { replace: true });

  const epoque = epoques.find((e) => e.id === filtre('epoque'));
  const mots = normaliser(filtre('q')).split(/\s+/).filter(Boolean);
  const liste = oeuvres.filter((o) => (!filtre('salle') || o.salle === filtre('salle'))
    && (!filtre('type') || o.type === filtre('type'))
    && (!epoque || dansEpoque(o, epoque))
    && mots.every((m) => normaliser(`${o.titre} ${o.id} ${o.annee ?? ''}`).includes(m)));
  const nomSalle = (id) => salles.find((s) => s.id === id)?.nom ?? id;

  return (
    <section aria-labelledby="titre-oeuvres">
      <div className="section-titre">
        <h2 id="titre-oeuvres">Œuvres</h2>
        <Link className="bouton bouton-principal" to="/admin/oeuvres/nouvelle">Nouvelle œuvre</Link>
      </div>
      <form className="admin-filtres" role="search" onSubmit={(e) => e.preventDefault()}>
        <Texte libelle="Chercher (titre, année, identifiant)" type="search" valeur={filtre('q')} onValeur={choisir('q')} />
        <Choix libelle="Salle" valeur={filtre('salle')} onValeur={choisir('salle')}>
          <option value="">Toutes les salles</option>
          {salles.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
        </Choix>
        <Choix libelle="Époque" valeur={filtre('epoque')} onValeur={choisir('epoque')}>
          <option value="">Toutes les époques</option>
          {epoques.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
        </Choix>
        <Choix libelle="Type" valeur={filtre('type')} onValeur={choisir('type')}>
          <option value="">Tous les types</option>
          {Object.entries(LIBELLES_TYPE).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
        </Choix>
      </form>
      <p className="discret" role="status">{liste.length} œuvre{liste.length > 1 ? 's' : ''}</p>
      <table className="admin-table">
        <thead>
          <tr><th scope="col">Titre</th><th scope="col">Année</th><th scope="col">Salle</th><th scope="col">Type</th></tr>
        </thead>
        <tbody>
          {liste.map((o) => (
            <tr key={o.id}>
              <th scope="row"><Link to={`/admin/oeuvres/${o.id}`}>{o.titre}</Link></th>
              <td>{anneeTexte(o)}</td>
              <td>{nomSalle(o.salle)}</td>
              <td>{LIBELLES_TYPE[o.type]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
