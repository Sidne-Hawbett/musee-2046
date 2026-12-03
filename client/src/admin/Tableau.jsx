import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { dansEpoque } from '../stores/epoque.js';
import { appeler } from './api.js';
import { EnTete, Vide } from './coquille.jsx';
import { manques, nOeuvres } from './etat.js';
import { Etiquettes } from './Oeuvres.jsx';
import { useAdmin } from './contexte.js';

const quand = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const majuscule = (s) => s[0].toUpperCase() + s.slice(1);
const APERCU = 8;

// Ce que désigne une ligne du journal : son nom et, s'il existe encore, un lien.
function cible({ action, cible: brute }, { oeuvres, salles, epoques }) {
  const [genre, id] = brute.includes('/') ? brute.split('/') : [action.startsWith('salle') ? 'salles' : action.startsWith('œuvre') ? 'oeuvres' : null, brute];
  const liste = { oeuvres, salles, epoques }[genre];
  if (!liste) return { nom: brute };
  const element = liste.find((e) => e.id === id);
  return element ? { nom: element.titre ?? element.nom, vers: `/admin/${genre}/${id}` } : { nom: id };
}

export default function Tableau() {
  useTitre('Espace admin : tableau de bord');
  const { contenu, auDeconnecte, version } = useAdmin();
  const { oeuvres, salles, epoques } = contenu;
  const [journal, setJournal] = useState(null);
  const [erreur, setErreur] = useState('');
  const [tout, setTout] = useState(false);

  useEffect(() => {
    appeler('/tableau').then((t) => setJournal(t.journal)).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [version]);

  const incompletes = oeuvres.map((o) => ({ o, manques: manques(o) })).filter((x) => x.manques.length);
  const decors = [
    ...salles.filter((s) => !s.photo).map((s) => ({ cle: s.id, nom: `Salle « ${s.nom} »`, vers: `/admin/salles/${s.id}` })),
    ...epoques.filter((e) => !e.photo).map((e) => ({ cle: e.id, nom: `Époque « ${e.nom} »`, vers: `/admin/epoques/${e.id}` })),
  ];
  const aFaire = incompletes.length + decors.length;
  const changements = (journal ?? []).filter((j) => !j.action.endsWith('connexion')).slice(0, 10);

  const compte = (nom, vers, n) => (
    <li key={vers}><Link to={vers}><span className="admin-ligne-nom">{nom}</span><span className="admin-ligne-detail">{nOeuvres(n)}</span></Link></li>
  );

  return (
    <>
      <EnTete titre="Tableau de bord" action={<Link className="bouton bouton-principal" to="/admin/oeuvres/nouvelle">+ Ajouter une œuvre</Link>} />
      <dl className="admin-chiffres">
        <div><dt>Œuvres</dt><dd>{oeuvres.length}</dd></div>
        <div><dt>Salles</dt><dd>{salles.length}</dd></div>
        <div><dt>À compléter</dt><dd>{aFaire}</dd></div>
      </dl>

      <section aria-labelledby="titre-a-completer">
        <h2 id="titre-a-completer">À compléter</h2>
        {aFaire === 0 ? <Vide><p>Rien à compléter : chaque fiche a sa photo, ses sources et des textes à la bonne longueur.</p></Vide> : (
          <>
            <ul className="admin-lignes">
              {decors.map((d) => (
                <li key={d.cle}><Link to={d.vers}><span className="admin-ligne-nom">{d.nom}</span><span className="admin-etiquette">sans photo</span></Link></li>
              ))}
              {incompletes.slice(0, tout ? undefined : APERCU).map(({ o, manques: m }) => (
                <li key={o.id}><Link to={`/admin/oeuvres/${o.id}`}><span className="admin-ligne-nom">{o.titre}</span><span className="admin-etats"><Etiquettes liste={m} /></span></Link></li>
              ))}
            </ul>
            {incompletes.length > APERCU && (
              <p className="admin-plus"><button type="button" className="bouton bouton-petit" aria-expanded={tout} onClick={() => setTout((t) => !t)}>
                {tout ? 'Réduire la liste' : `Voir les ${incompletes.length} œuvres à compléter`}
              </button></p>
            )}
          </>
        )}
      </section>

      <div className="admin-colonnes egales">
        <section aria-labelledby="titre-par-salle">
          <h2 id="titre-par-salle">Par salle</h2>
          <ul className="admin-lignes">{salles.map((s) => compte(s.nom, `/admin/oeuvres?salle=${s.id}`, s.nombreOeuvres))}</ul>
        </section>
        <section aria-labelledby="titre-par-epoque">
          <h2 id="titre-par-epoque">Par époque</h2>
          <ul className="admin-lignes">{epoques.map((e) => compte(e.nom, `/admin/oeuvres?epoque=${e.id}`, oeuvres.filter((o) => dansEpoque(o, e)).length))}</ul>
        </section>
      </div>

      <section aria-labelledby="titre-journal-admin">
        <h2 id="titre-journal-admin">Dernières modifications</h2>
        {erreur && <p className="admin-erreur" role="alert">{erreur}</p>}
        {!journal ? !erreur && <p role="status">Chargement…</p> : changements.length === 0 ? <Vide><p>Aucune modification pour l'instant.</p></Vide> : (
          <ul className="admin-lignes">
            {changements.map((j) => {
              const c = cible(j, contenu);
              const dans = (
                <>
                  <span className="admin-ligne-nom">{majuscule(j.action)} : {c.nom}</span>
                  <time className="admin-ligne-detail" dateTime={j.date}>{quand(j.date)}</time>
                </>
              );
              return <li key={j.id}>{c.vers ? <Link to={c.vers}>{dans}</Link> : <span className="admin-ligne">{dans}</span>}</li>;
            })}
          </ul>
        )}
      </section>
    </>
  );
}
