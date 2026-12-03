import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { EnTete, Vide } from './coquille.jsx';
import { cibleDe, dateComplete, iconeDe, ilYA, majuscule } from './journal.js';
import { useAdmin } from './contexte.js';

const PAS = 50;

// Des lignes grises le temps que les données arrivent.
export function Squelette({ lignes = 5, texte = 'Chargement…' }) {
  return (
    <div role="status" className="bo-squelette">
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
  const [entrees, setEntrees] = useState(null);
  const [erreur, setErreur] = useState('');
  const section = useRef(null);
  const ajoutee = useRef(null);

  useEffect(() => {
    // Une ligne de plus que demandé : elle dit s'il en reste.
    appeler(`/journal?n=${nombre + 1}`).then(setEntrees).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [nombre, version]);

  // « Afficher plus » au clavier : le focus passe à la première ligne ajoutée.
  useEffect(() => {
    if (ajoutee.current === null) return;
    const ligne = section.current?.querySelectorAll('li')[ajoutee.current];
    if (!ligne) return;
    (ligne.querySelector('a') ?? section.current).focus();
    ajoutee.current = null;
  }, [entrees]);

  return (
    <>
      <EnTete titre="Journal" sous="Connexions et modifications, de la plus récente à la plus ancienne." />
      <section ref={section} className="bo-carte" tabIndex={-1} aria-label="Entrées du journal">
        {erreur && <p className="admin-erreur" role="alert">{erreur}</p>}
        {!entrees ? !erreur && <Squelette lignes={8} /> : entrees.length === 0 ? <Vide><p>Le journal est vide.</p></Vide> : <Entrees entrees={entrees.slice(0, nombre)} />}
        {entrees?.length > nombre && (
          <p className="admin-plus">
            <button type="button" className="bouton" onClick={() => { ajoutee.current = nombre; setNombre((n) => n + PAS); }}>Afficher plus</button>
          </p>
        )}
      </section>
    </>
  );
}
