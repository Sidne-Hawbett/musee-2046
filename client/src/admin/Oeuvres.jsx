import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Planche from '../components/Planche.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { anneeTexte, LIBELLES_TYPE } from '../stores/musee.js';
import { dansEpoque } from '../stores/epoque.js';
import { Choix, Texte } from './formulaire.jsx';
import { EnTete, Vide } from './coquille.jsx';
import { epoqueDe, manques, MANQUES, normaliser, nOeuvres } from './etat.js';
import { useAdmin } from './contexte.js';

const PAS = 25;
const FILTRES = ['q', 'salle', 'epoque', 'type', 'etat'];
const COLONNES = [['titre', 'Titre'], ['annee', 'Année'], ['salle', 'Salle'], ['epoque', 'Époque'], ['etat', 'État']];

export const Etiquettes = ({ liste }) => (
  liste.length === 0
    ? <span className="admin-etiquette complete">complète</span>
    : liste.map((m) => <span key={m} className="admin-etiquette">{MANQUES[m]}</span>)
);

export default function Oeuvres() {
  useTitre('Espace admin : œuvres');
  const { contenu: { oeuvres, salles, epoques } } = useAdmin();
  const naviguer = useNavigate();
  const { search } = useLocation();
  // Filtres, tri et nombre affiché vivent dans l'adresse : on les retrouve en revenant d'une fiche.
  const [params, setParams] = useSearchParams();
  const filtre = (cle) => params.get(cle) ?? '';
  const poser = (valeurs) => setParams((p) => {
    const suite = new URLSearchParams(p);
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (valeur) suite.set(cle, valeur);
      else suite.delete(cle);
    }
    return suite;
  }, { replace: true, preventScrollReset: true });
  const choisir = (cle) => (valeur) => poser({ [cle]: valeur, n: '' });

  const [avances, setAvances] = useState(() => window.matchMedia('(min-width: 62rem)').matches || FILTRES.slice(1).some((f) => params.has(f)));
  const nomSalle = (id) => salles.find((s) => s.id === id)?.nom ?? id;

  const epoque = epoques.find((e) => e.id === filtre('epoque'));
  const mots = normaliser(filtre('q')).split(/\s+/).filter(Boolean);
  const etat = filtre('etat');
  let liste = oeuvres
    .map((o) => ({ ...o, manques: manques(o), ere: epoqueDe(o, epoques) }))
    .filter((o) => (!filtre('salle') || o.salle === filtre('salle'))
      && (!filtre('type') || o.type === filtre('type'))
      && (!epoque || dansEpoque(o, epoque))
      && (!etat || (etat === 'a-completer' ? o.manques.length > 0 : o.manques.includes(etat)))
      && mots.every((m) => normaliser(`${o.titre} ${o.id} ${o.annee ?? ''}`).includes(m)));

  const tri = filtre('tri');
  const sens = filtre('sens') === 'desc' ? -1 : 1;
  if (tri) {
    const cle = {
      titre: (o) => o.titre,
      annee: (o) => o.annee ?? 9999,
      salle: (o) => nomSalle(o.salle),
      epoque: (o) => epoques.indexOf(o.ere),
      etat: (o) => o.manques.length,
    }[tri];
    if (cle) {
      liste = [...liste].sort((a, b) => {
        const [x, y] = [cle(a), cle(b)];
        return sens * (typeof x === 'string' ? x.localeCompare(y, 'fr') : x - y) || a.titre.localeCompare(b.titre, 'fr');
      });
    }
  }

  const affichees = Math.max(PAS, Number(filtre('n')) || PAS);
  const visibles = liste.slice(0, affichees);
  const reste = liste.length - visibles.length;
  const actifs = FILTRES.filter((f) => filtre(f)).length;
  const trier = (colonne) => poser({ tri: colonne, sens: tri === colonne && sens === 1 ? 'desc' : '' });
  const effacer = () => poser(Object.fromEntries([...FILTRES, 'n'].map((f) => [f, ''])));

  // « Afficher plus » au clavier : le focus passe à la première ligne ajoutée.
  const corps = useRef(null);
  const ajoutee = useRef(null);
  useEffect(() => {
    if (ajoutee.current === null) return;
    corps.current?.rows[ajoutee.current]?.querySelector('a')?.focus();
    ajoutee.current = null;
  }, [affichees]);

  const ouvrir = (o) => (e) => {
    if (e.target.closest('a') || String(window.getSelection())) return;
    naviguer(`/admin/oeuvres/${o.id}`, { state: { retour: search } });
  };

  return (
    <>
      <EnTete titre="Œuvres" action={<Link className="bouton bouton-principal" to="/admin/oeuvres/nouvelle">+ Ajouter une œuvre</Link>} />
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <Texte libelle="Chercher (titre, année, identifiant)" type="search" valeur={filtre('q')} onValeur={choisir('q')} />
        <button type="button" className="bouton bouton-petit admin-bascule" aria-expanded={avances} onClick={() => setAvances((a) => !a)}>
          Filtres et tri{actifs - (filtre('q') ? 1 : 0) > 0 && ` (${actifs - (filtre('q') ? 1 : 0)})`}
        </button>
        {avances && (
          <div className="admin-filtres">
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
            <Choix libelle="État" valeur={etat} onValeur={choisir('etat')}>
              <option value="">Tous les états</option>
              <option value="a-completer">À compléter</option>
              {Object.entries(MANQUES).map(([v, nom]) => <option key={v} value={v}>{nom[0].toUpperCase() + nom.slice(1)}</option>)}
            </Choix>
            {/* Sur téléphone, le tableau n'a plus d'en-têtes : le tri passe par ces listes. */}
            <div className="admin-tri-etroit">
              <Choix libelle="Trier par" valeur={tri} onValeur={(v) => poser({ tri: v, sens: '' })}>
                <option value="">Ordre du musée</option>
                {COLONNES.map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
              </Choix>
              <Choix libelle="Sens" valeur={filtre('sens')} onValeur={(v) => poser({ sens: v })}>
                <option value="">Croissant</option>
                <option value="desc">Décroissant</option>
              </Choix>
            </div>
          </div>
        )}
      </form>
      <div className="admin-resultat">
        <p role="status">{liste.length === oeuvres.length ? nOeuvres(liste.length) : `${nOeuvres(liste.length)} sur ${oeuvres.length}`}</p>
        {actifs > 0 && <button type="button" className="bouton bouton-petit" onClick={effacer}>Effacer les filtres</button>}
      </div>

      {liste.length === 0 ? (
        <Vide>
          <p>Aucune œuvre ne correspond.</p>
          <button type="button" className="bouton" onClick={effacer}>Effacer les filtres</button>
        </Vide>
      ) : (
        <table className="admin-table">
          <caption className="visuellement-cache">Œuvres du musée ; les en-têtes de colonne trient la liste</caption>
          <thead>
            <tr>
              <th scope="col"><span className="visuellement-cache">Photo</span></th>
              {COLONNES.map(([cle, nom]) => (
                <th key={cle} scope="col" aria-sort={tri === cle ? (sens === 1 ? 'ascending' : 'descending') : undefined}>
                  <button type="button" onClick={() => trier(cle)}>
                    {nom} <span aria-hidden="true">{tri === cle ? (sens === 1 ? '▲' : '▼') : '↕'}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={corps}>
            {visibles.map((o) => (
              <tr key={o.id} onClick={ouvrir(o)}>
                <td className="admin-vignette">
                  <Planche oeuvre={o} couleur={salles.find((s) => s.id === o.salle)?.couleur} decorative />
                </td>
                <th scope="row"><Link to={`/admin/oeuvres/${o.id}`} state={{ retour: search }}>{o.titre}</Link></th>
                <td>{anneeTexte(o)}</td>
                <td>{nomSalle(o.salle)}</td>
                <td>{o.ere?.nom ?? '—'}</td>
                <td className="admin-etats"><Etiquettes liste={o.manques} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {reste > 0 && (
        <p className="admin-plus">
          <button type="button" className="bouton" onClick={() => { ajoutee.current = visibles.length; poser({ n: String(affichees + PAS) }); }}>
            Afficher plus ({reste} restante{reste > 1 ? 's' : ''})
          </button>
        </p>
      )}
    </>
  );
}
