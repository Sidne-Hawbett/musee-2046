// La liste des œuvres : des vues en onglets, des filtres en pastilles, des lignes serrées, des
// actions sur plusieurs œuvres. Vue, filtres, tri et page vivent dans l'adresse.
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import Planche from '../components/Planche.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { anneeTexte, LIBELLES_TYPE } from '../stores/musee.js';
import { dansEpoque } from '../stores/epoque.js';
import { appeler } from './api.js';
import { Sommaire, useEnvoi } from './formulaire.jsx';
import { EnTete, Roue, Vide } from './coquille.jsx';
import { epoqueDe, exporterOeuvres, manques, MANQUES, normaliser, nOeuvres, VUES } from './etat.js';
import { useAdmin } from './contexte.js';

const PAR_PAGE = 25;
const FILTRES = ['q', 'salle', 'epoque', 'type', 'etat'];
const COLONNES = [['titre', 'Titre'], ['annee', 'Année'], ['salle', 'Salle'], ['epoque', 'Époque'], ['etat', 'Alertes']];

// Rien quand tout va bien : seules les alertes se voient.
export const Etiquettes = ({ liste }) => liste.map((m) => (
  <span key={m} className="bo-badge"><Icone nom="alerte" taille={16} /> {MANQUES[m]}</span>
));

function Pilule({ libelle, valeur, onValeur, children }) {
  return (
    <label className={`bo-pilule${valeur ? ' active' : ''}`}>
      <span>{libelle}</span>
      <select value={valeur} onChange={(e) => onValeur(e.target.value)}>{children}</select>
    </label>
  );
}

export default function Oeuvres() {
  useTitre('Espace admin : œuvres');
  const { contenu: { oeuvres, salles, epoques }, auDeconnecte, actualiser } = useAdmin();
  const naviguer = useNavigate();
  const { search } = useLocation();
  const [params, setParams] = useSearchParams();
  const filtre = (cle) => params.get(cle) ?? '';
  // Chaque choix s'ajoute à l'historique (« Précédent » le défait) ; la frappe d'une recherche non.
  const poser = (valeurs, options) => setParams((p) => {
    const suite = new URLSearchParams(p);
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (valeur) suite.set(cle, valeur);
      else suite.delete(cle);
    }
    return suite;
  }, { preventScrollReset: true, ...options });
  const choisir = (cle) => (valeur) => poser({ [cle]: valeur, page: '' });

  const nomSalle = (id) => salles.find((s) => s.id === id)?.nom ?? id;
  const couleur = (id) => salles.find((s) => s.id === id)?.couleur;
  const toutes = oeuvres.map((o) => ({ ...o, manques: manques(o), ere: epoqueDe(o, epoques) }));
  const vue = VUES.find((v) => v.id === filtre('vue')) ?? VUES[0];
  const epoque = epoques.find((e) => e.id === filtre('epoque'));
  const mots = normaliser(filtre('q')).split(/\s+/).filter(Boolean);
  let liste = toutes.filter((o) => vue.garde(o, epoques)
    && (!filtre('salle') || o.salle === filtre('salle'))
    && (!filtre('type') || o.type === filtre('type'))
    && (!epoque || dansEpoque(o, epoque))
    && (!filtre('etat') || o.manques.includes(filtre('etat')))
    && mots.every((m) => normaliser(`${o.titre} ${o.id} ${o.annee ?? ''}`).includes(m)));

  const tri = filtre('tri');
  const sens = filtre('sens') === 'desc' ? -1 : 1;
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

  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(filtre('page'))) || 1));
  const debut = (page - 1) * PAR_PAGE;
  const visibles = liste.slice(debut, debut + PAR_PAGE);
  const intervalle = liste.length ? `${debut + 1}–${debut + visibles.length} sur ${liste.length}` : '0 sur 0';
  const actifs = FILTRES.filter((f) => filtre(f)).length;
  const trier = (colonne) => poser({ tri: colonne, sens: tri === colonne && sens === 1 ? 'desc' : '', page: '' });
  const effacer = () => poser(Object.fromEntries([...FILTRES, 'page'].map((f) => [f, ''])));

  // La sélection ne porte que sur ce que les filtres montrent : rien de caché n'est modifié.
  const [coches, setCoches] = useState(() => new Set());
  const selection = liste.filter((o) => coches.has(o.id));
  const surPage = visibles.filter((o) => coches.has(o.id)).length;
  const cocher = (ids, oui) => setCoches((s) => {
    const suite = new Set(s);
    ids.forEach((id) => (oui ? suite.add(id) : suite.delete(id)));
    return suite;
  });
  const caseTete = useRef(null);
  useEffect(() => {
    if (caseTete.current) caseTete.current.indeterminate = surPage > 0 && surPage < visibles.length;
  });

  const lot = useEnvoi(auDeconnecte);
  const [vers, setVers] = useState('');
  const idVers = useId();
  const titre = useRef(null);
  async function deplacer(e) {
    e.preventDefault();
    if (lot.enCours || !vers) return;
    const ids = selection.map((o) => o.id);
    const fait = await lot.envoyer(async () => {
      await appeler('/oeuvres-lot/salle', 'POST', { ids, salle: vers });
      await actualiser();
    }, `${nOeuvres(ids.length)} déplacée${ids.length > 1 ? 's' : ''} vers « ${nomSalle(vers)} ».`);
    if (!fait) return;
    setCoches(new Set());
    setVers('');
    titre.current?.focus();
  }

  // Changement de page par ses boutons : on revient en haut de la liste.
  const allerPage = (n) => {
    if (n < 1 || n > pages) return;
    poser({ page: n > 1 ? String(n) : '' });
    titre.current?.focus();
    titre.current?.scrollIntoView({ block: 'start' });
  };

  const ouvrir = (o) => (e) => {
    if (e.target.closest('a, input, label') || String(window.getSelection())) return;
    naviguer(`/admin/oeuvres/${o.id}`, { state: { retour: search } });
  };

  const adresseVue = (id) => {
    const suite = new URLSearchParams(params);
    suite.delete('page');
    if (id === VUES[0].id) suite.delete('vue');
    else suite.set('vue', id);
    const texte = suite.toString();
    return { search: texte ? `?${texte}` : '' };
  };

  return (
    <>
      <EnTete titre="Œuvres" action={<Link className="bouton bouton-principal" to="/admin/oeuvres/nouvelle">+ Ajouter une œuvre</Link>} />

      <div className="bo-carte bo-liste">
        <nav aria-label="Vues">
          <ul className="bo-onglets">
            {VUES.map((v) => (
              <li key={v.id}>
                <Link to={adresseVue(v.id)} preventScrollReset aria-current={v === vue ? 'true' : undefined}>
                  {v.nom} <span className="bo-pastille">{toutes.filter((o) => v.garde(o, epoques)).length}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <form role="search" className="bo-filtres" onSubmit={(e) => e.preventDefault()}>
          <label className="bo-chercher">
            <Icone nom="recherche" />
            <span className="visuellement-cache">Chercher (titre, année, identifiant)</span>
            <input type="search" placeholder="Titre, année, identifiant…" value={filtre('q')} onChange={(e) => poser({ q: e.target.value, page: '' }, { replace: true })} />
          </label>
          <Pilule libelle="Salle" valeur={filtre('salle')} onValeur={choisir('salle')}>
            <option value="">Toutes</option>
            {salles.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
          </Pilule>
          <Pilule libelle="Époque" valeur={filtre('epoque')} onValeur={choisir('epoque')}>
            <option value="">Toutes</option>
            {epoques.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </Pilule>
          <Pilule libelle="Type" valeur={filtre('type')} onValeur={choisir('type')}>
            <option value="">Tous</option>
            {Object.entries(LIBELLES_TYPE).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
          </Pilule>
          <Pilule libelle="Alerte" valeur={filtre('etat')} onValeur={choisir('etat')}>
            <option value="">Toutes</option>
            {Object.entries(MANQUES).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
          </Pilule>
          {/* Sur téléphone, le tableau n'a plus d'en-têtes : le tri passe par ces pastilles. */}
          <span className="bo-tri-etroit">
            <Pilule libelle="Tri" valeur={tri} onValeur={(v) => poser({ tri: v, sens: '', page: '' })}>
              <option value="">Ordre du musée</option>
              {COLONNES.map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
            </Pilule>
            {tri && (
              <Pilule libelle="Sens" valeur={filtre('sens')} onValeur={(v) => poser({ sens: v, page: '' })}>
                <option value="">Croissant</option>
                <option value="desc">Décroissant</option>
              </Pilule>
            )}
          </span>
          {actifs > 0 && <button type="button" className="lien-bouton bo-effacer" onClick={effacer}>Effacer les filtres</button>}
        </form>

        <h2 ref={titre} tabIndex={-1} className="visuellement-cache">Résultats</h2>
        <p className="visuellement-cache" role="status">{selection.length > 0 ? `${nOeuvres(selection.length)} sélectionnée${selection.length > 1 ? 's' : ''}` : ''}</p>
        {selection.length > 0 && (
          <form ref={lot.formulaire} className="bo-lot" onSubmit={deplacer} noValidate aria-label="Actions sur la sélection">
            <strong>{selection.length} sélectionnée{selection.length > 1 ? 's' : ''}</strong>
            {selection.length < liste.length && <button type="button" className="lien-bouton" onClick={() => cocher(liste.map((o) => o.id), true)}>Tout sélectionner ({liste.length})</button>}
            <span className="bo-lot-salle">
              <label htmlFor={idVers}>Changer de salle</label>
              <span className="deroulant">
                <select id={idVers} value={vers} onChange={(e) => setVers(e.target.value)}>
                  <option value="">Choisir…</option>
                  {salles.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
              </span>
              <button type="submit" className="bouton bouton-petit" aria-disabled={!vers || lot.enCours} aria-busy={lot.enCours || undefined}>{lot.enCours ? <><Roue /> Déplacement…</> : 'Déplacer'}</button>
            </span>
            <button type="button" className="bouton bouton-petit" onClick={() => exporterOeuvres(selection)}>Exporter en JSON</button>
            <button type="button" className="lien-bouton" onClick={() => { setCoches(new Set()); titre.current?.focus(); }}>Désélectionner</button>
            <Sommaire envoi={lot} />
          </form>
        )}

        {liste.length === 0 ? (
          <Vide>
            <p>Aucune œuvre ne correspond.</p>
            {actifs > 0
              ? <button type="button" className="bouton" onClick={effacer}>Effacer les filtres</button>
              : <Link className="bouton" to={adresseVue(VUES[0].id)}>Voir toutes les œuvres</Link>}
          </Vide>
        ) : (
          <table className="admin-table">
            <caption className="visuellement-cache">Œuvres du musée ; les en-têtes de colonne trient la liste</caption>
            <thead>
              <tr>
                <th scope="col" className="bo-case">
                  <label><input ref={caseTete} type="checkbox" checked={surPage > 0 && surPage === visibles.length} onChange={(e) => cocher(visibles.map((o) => o.id), e.target.checked)} /><span className="bo-case-texte">Sélectionner la page</span></label>
                </th>
                <th scope="col" className="admin-vignette"><span className="visuellement-cache">Photo</span></th>
                {COLONNES.map(([c, nom]) => (
                  <th key={c} scope="col" aria-sort={tri === c ? (sens === 1 ? 'ascending' : 'descending') : undefined}>
                    <button type="button" onClick={() => trier(c)}>
                      {nom} <span aria-hidden="true">{tri === c ? (sens === 1 ? '▲' : '▼') : '↕'}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibles.map((o) => (
                <tr key={o.id} onClick={ouvrir(o)} className={coches.has(o.id) ? 'cochee' : undefined}>
                  <td className="bo-case">
                    <label><input type="checkbox" checked={coches.has(o.id)} onChange={(e) => cocher([o.id], e.target.checked)} /><span className="visuellement-cache">Sélectionner « {o.titre} »</span></label>
                  </td>
                  <td className="admin-vignette"><Planche oeuvre={o} couleur={couleur(o.salle)} decorative /></td>
                  <th scope="row">
                    <Link to={`/admin/oeuvres/${o.id}`} state={{ retour: search }}>
                      <span className="bo-titre-ligne">{o.titre}</span> <span className="bo-id">{o.id}</span>
                    </Link>
                  </th>
                  <td className="bo-annee">{anneeTexte(o)}</td>
                  <td className="bo-salle"><span className="bo-point" style={{ background: couleur(o.salle) }} aria-hidden="true" /> {nomSalle(o.salle)}</td>
                  <td className="bo-epoque">{o.ere?.nom ?? '—'}</td>
                  <td className="bo-alertes">{o.manques.length ? <Etiquettes liste={o.manques} /> : <span className="visuellement-cache">Rien à signaler</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <nav className="bo-pagination" aria-label="Pagination">
          <p role="status">{intervalle}{liste.length !== oeuvres.length && ` (${oeuvres.length} au musée)`}</p>
          {pages > 1 && (
            <div>
              <button type="button" className="bouton bouton-petit" aria-disabled={page === 1} onClick={() => allerPage(page - 1)}><Icone nom="gauche" taille={18} /> Précédent</button>
              <button type="button" className="bouton bouton-petit" aria-disabled={page === pages} onClick={() => allerPage(page + 1)}>Suivant <Icone nom="droite" taille={18} /></button>
            </div>
          )}
        </nav>
      </div>
    </>
  );
}
