import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { EnTete, Roue, Vide } from './coquille.jsx';
import { cibleDe, dateComplete, iconeDe, ilYA, majuscule } from './journal.js';
import { useAdmin } from './contexte.js';

const PAS = 50;

// Des lignes grises le temps que les données arrivent. « enListe » : à la forme de la liste des
// œuvres (vignette, titre, détail).
export function Squelette({ lignes = 5, enListe = false, texte = 'Chargement…' }) {
  return (
    <div role="status" className={`bo-squelette${enListe ? ' en-liste' : ''}`}>
      <span className="visuellement-cache">{texte}</span>
      {Array.from({ length: lignes }, (_, i) => <span key={i} aria-hidden="true" />)}
    </div>
  );
}

export function Entrees({ entrees }) {
  const { contenu } = useAdmin();
  return (
    <ul className="admin-lignes bo-journal">
      {entrees.map((j) => {
        const c = cibleDe(j, contenu);
        const dans = (
          <>
            <Icone nom={iconeDe(j)} />
            <span className="admin-ligne-nom">
              {majuscule(j.action)} : {c.nom}
              <span className="bo-qui"> par {j.identifiant ?? 'un compte supprimé'}</span>
            </span>
            <time className="admin-ligne-detail" dateTime={j.date} title={dateComplete(j.date)}>{ilYA(j.date)}</time>
          </>
        );
        return <li key={j.id}>{c.vers ? <Link to={c.vers}>{dans}</Link> : <span className="admin-ligne">{dans}</span>}</li>;
      })}
    </ul>
  );
}

export default function Journal() {
  useTitre('Espace admin : journal');
  const { auDeconnecte, version } = useAdmin();
  const [nombre, setNombre] = useState(PAS);
  const [recu, setRecu] = useState(null); // { n, liste } : ce qui a été demandé, et la réponse
  const [erreur, setErreur] = useState('');
  const [essai, setEssai] = useState(0);
  const section = useRef(null);
  const ajoutee = useRef(null);
  const entrees = recu?.liste;
  const enCours = Boolean(recu) && recu.n < nombre && !erreur;

  useEffect(() => {
    // Une ligne de plus que demandé : elle dit s'il en reste.
    setErreur('');
    appeler(`/journal?n=${nombre + 1}`).then((liste) => setRecu({ n: nombre, liste })).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [nombre, version, essai]);

  // « Afficher plus » au clavier : le focus passe à la première ligne ajoutée.
  useEffect(() => {
    if (ajoutee.current === null) return;
    const ligne = section.current?.querySelectorAll('li')[ajoutee.current];
    if (!ligne) return;
    (ligne.querySelector('a') ?? section.current).focus();
    ajoutee.current = null;
  }, [recu]);

  function plus() {
    if (enCours) return;
    ajoutee.current = recu.n;
    // Après un échec, le même bouton redemande la même page.
    if (nombre === recu.n + PAS) setEssai((e) => e + 1);
    else setNombre(recu.n + PAS);
  }

  return (
    <>
      <EnTete titre="Journal" sous="Connexions et modifications, de la plus récente à la plus ancienne." />
      <section ref={section} className="bo-carte" tabIndex={-1} aria-label="Entrées du journal">
        {erreur && <p className="admin-erreur" role="alert">{erreur}</p>}
        {!entrees ? !erreur && <Squelette lignes={8} /> : entrees.length === 0 ? <Vide><p>Le journal est vide.</p></Vide> : <Entrees entrees={entrees.slice(0, recu.n)} />}
        {recu && entrees.length > recu.n && (
          <p className="admin-plus">
            <button type="button" className="bouton" aria-disabled={enCours} aria-busy={enCours || undefined} onClick={plus}>
              {enCours ? <><Roue /> Chargement…</> : 'Afficher plus'}
            </button>
          </p>
        )}
      </section>
    </>
  );
}
