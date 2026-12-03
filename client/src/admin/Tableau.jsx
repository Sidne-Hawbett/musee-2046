// Le tableau de bord : où en est le musée, et quoi faire ensuite.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { dansEpoque } from '../stores/epoque.js';
import { appeler } from './api.js';
import { EnTete, Vide } from './coquille.jsx';
import { exporterOeuvres, geste, manques, nOeuvres } from './etat.js';
import { Entrees, Squelette } from './Journal.jsx';
import { useAdmin } from './contexte.js';

const APERCU = 8;

function Chiffre({ nom, valeur, detail, icone, vers, dehors }) {
  const dans = (
    <>
      <span className="bo-chiffre-nom"><Icone nom={icone} /> {nom}</span>
      <strong>{valeur}</strong>
      <span className="bo-chiffre-detail">{detail}</span>
    </>
  );
  return (
    <li>
      {dehors
        ? <a href={vers} target="_blank" rel="noopener">{dans}<span className="visuellement-cache"> (nouvel onglet)</span></a>
        : <Link to={vers}>{dans}</Link>}
    </li>
  );
}

// De petites barres : la longueur compare, le nombre est écrit.
function Barres({ titre, id, lignes }) {
  const maximum = Math.max(1, ...lignes.map((l) => l.n));
  return (
    <section className="bo-carte" aria-labelledby={id}>
      <h2 id={id}>{titre}</h2>
      <ul className="bo-barres">
        {lignes.map((l) => (
          <li key={l.vers}>
            <Link to={l.vers}>
              <span className="bo-barre-nom">{l.nom}</span>
              <span className="bo-barre-nombre">{nOeuvres(l.n)}</span>
              <span className="bo-barre-fond" aria-hidden="true"><span style={{ width: `${(100 * l.n) / maximum}%`, background: l.couleur }} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Tableau() {
  useTitre('Espace admin : tableau de bord');
  const { contenu: { oeuvres, salles, epoques }, auDeconnecte, version, session } = useAdmin();
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState('');
  const [tout, setTout] = useState(false);

  useEffect(() => {
    appeler('/tableau').then(setDonnees).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [version]);

  const incompletes = oeuvres.map((o) => ({ o, manques: manques(o) })).filter((x) => x.manques.length);
  const combien = (m) => incompletes.filter((x) => x.manques.includes(m)).length;
  const aFaire = [
    ...salles.filter((s) => !s.photo).map((s) => ({ cle: `salle-${s.id}`, nom: `Salle « ${s.nom} »`, constat: 'sans photo', action: 'Ajouter une photo', vers: `/admin/salles/${s.id}` })),
    ...epoques.filter((e) => !e.photo).map((e) => ({ cle: `epoque-${e.id}`, nom: `Époque « ${e.nom} »`, constat: 'sans photo', action: 'Ajouter une photo', vers: `/admin/epoques/${e.id}` })),
    ...incompletes.flatMap(({ o, manques: m }) => m.map((manque) => ({ cle: `${o.id}-${manque}`, nom: o.titre, vers: `/admin/oeuvres/${o.id}`, ...geste(o, manque) }))),
  ];
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <EnTete titre={`Bonjour, ${session}`} sous={date.charAt(0).toUpperCase() + date.slice(1)} />

      <ul className="bo-chiffres">
        <Chiffre nom="Œuvres" icone="cadre" valeur={oeuvres.length} detail={`dans ${salles.length} salles`} vers="/admin/oeuvres" />
        <Chiffre nom="Photos manquantes" icone="alerte" valeur={combien('photo')} detail={combien('photo') ? 'voir les fiches' : 'toutes en ont une'} vers="/admin/oeuvres?vue=sans-photo" />
        <Chiffre nom="Sources manquantes" icone="fiche" valeur={combien('source')} detail={combien('source') ? 'voir les fiches' : 'toutes en ont une'} vers="/admin/oeuvres?etat=source" />
        <Chiffre nom="Votes du jour" icone="coche" valeur={donnees ? donnees.votes.jour : '…'} detail={donnees ? `${donnees.votes.total} depuis le début` : 'chargement'} vers="/coup-de-coeur" dehors />
      </ul>

      <div className="bo-tableau">
        <div className="bo-colonne">
          <section className="bo-carte" aria-labelledby="titre-a-faire">
            <h2 id="titre-a-faire">À faire {aFaire.length > 0 && <span className="bo-score">{aFaire.length}</span>}</h2>
            {aFaire.length === 0 ? <Vide><p>Rien à faire : chaque fiche a sa photo, ses sources et des textes à la bonne longueur.</p></Vide> : (
              <>
                <ul className="bo-a-faire">
                  {aFaire.slice(0, tout ? undefined : APERCU).map((x) => (
                    <li key={x.cle}>
                      <span className="admin-ligne-nom">{x.nom} <span className="bo-badge">{x.constat}</span></span>
                      <Link className="bouton bouton-petit" to={x.vers} state={x.ouvrir ? { ouvrir: x.ouvrir } : undefined}>
                        {x.action}<span className="visuellement-cache"> : {x.nom}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {aFaire.length > APERCU && (
                  <p className="admin-plus"><button type="button" className="bouton bouton-petit" aria-expanded={tout} onClick={() => setTout((t) => !t)}>
                    {tout ? 'Réduire la liste' : `Voir les ${aFaire.length} lignes`}
                  </button></p>
                )}
              </>
            )}
          </section>

          <section className="bo-carte" aria-labelledby="titre-journal-admin">
            <h2 id="titre-journal-admin">Dernières modifications</h2>
            {erreur && <p className="admin-erreur" role="alert">{erreur}</p>}
            {!donnees ? !erreur && <Squelette lignes={4} /> : donnees.modifications.length === 0
              ? <Vide><p>Aucune modification pour l'instant.</p></Vide>
              : <Entrees entrees={donnees.modifications} />}
            <p className="admin-plus"><Link to="/admin/journal">Tout le journal</Link></p>
          </section>
        </div>

        <div className="bo-colonne">
          <section className="bo-carte" aria-labelledby="titre-raccourcis">
            <h2 id="titre-raccourcis">Raccourcis</h2>
            <div className="bo-raccourcis">
              <Link className="bouton bouton-principal" to="/admin/oeuvres/nouvelle">+ Ajouter une œuvre</Link>
              <button type="button" className="bouton" onClick={() => exporterOeuvres(oeuvres)}>Exporter en JSON</button>
              <a className="bouton" href="/" target="_blank" rel="noopener">Voir le site <Icone nom="externe" taille={18} /><span className="visuellement-cache"> (nouvel onglet)</span></a>
            </div>
          </section>
          <Barres titre="Par salle" id="titre-par-salle" lignes={salles.map((s) => ({ vers: `/admin/oeuvres?salle=${s.id}`, nom: s.nom, n: s.nombreOeuvres, couleur: s.couleur }))} />
          <Barres titre="Par époque" id="titre-par-epoque" lignes={epoques.map((e) => ({ vers: `/admin/oeuvres?epoque=${e.id}`, nom: e.nom, n: oeuvres.filter((o) => dansEpoque(o, e)).length }))} />
        </div>
      </div>
    </>
  );
}
