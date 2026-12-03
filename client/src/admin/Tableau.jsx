import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { useAdmin } from './contexte.js';

const quand = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export default function Tableau() {
  useTitre('Espace admin : tableau de bord');
  const { auDeconnecte, version } = useAdmin();
  const [tableau, setTableau] = useState(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    appeler('/tableau').then(setTableau).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [version]);

  if (erreur) return <p className="admin-erreur" role="alert">{erreur}</p>;
  if (!tableau) return <p role="status">Chargement…</p>;
  const total = tableau.salles.reduce((n, s) => n + s.nombreOeuvres, 0);

  return (
    <div className="admin-colonnes">
      <section aria-labelledby="titre-salles">
        <h2 id="titre-salles">{total} œuvres, {tableau.salles.length} salles</h2>
        <ul className="admin-liste">
          {tableau.salles.map((s) => (
            <li key={s.id}>
              <Link to={`/admin/oeuvres?salle=${s.id}`}>{s.nom}</Link>
              <span>{s.nombreOeuvres} œuvre{s.nombreOeuvres > 1 ? 's' : ''}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="titre-journal-admin">
        <h2 id="titre-journal-admin">Dernières actions</h2>
        {tableau.journal.length === 0 ? <p>Rien pour l'instant.</p> : (
          <ul className="admin-liste">
            {tableau.journal.map((j) => (
              <li key={j.id}>
                <span>{j.action} : {j.cible}</span>
                <time dateTime={j.date}>{quand(j.date)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
