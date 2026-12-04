import { Cadenas } from './Coffre.jsx';

// Les quatre coffres, accrochés comme des œuvres : une photo, un cartel. Scellé, l'image est
// éteinte (noir et blanc, voilée) ; ouvert, elle retrouve ses couleurs. L'état est toujours
// écrit en toutes lettres : jamais seulement par l'image ou la couleur.
const deux = (n) => String(n).padStart(2, '0');

export default function Galerie({ niveaux, dossiers, courant }) {
  return (
    <ol className="cyber-galerie" aria-label="Les coffres de la mission">
      {niveaux.map((v) => {
        const ouvert = Boolean(dossiers[v.n]);
        const enCours = v.n === courant;
        const etat = ouvert ? 'Ouvert' : enCours ? 'En cours' : 'Scellé';
        return (
          <li
            key={v.n}
            className={`cyber-oeuvre${ouvert ? ' est-ouvert' : ''}${enCours ? ' est-courant' : ''}`}
            aria-current={enCours ? 'step' : undefined}
          >
            <div className="cyber-oeuvre-cadre">
              {v.visuel && <img src={v.visuel.fichier} alt="" loading="lazy" decoding="async" />}
              {!ouvert && <span className="cyber-oeuvre-sceau"><Cadenas ouvert={false} /></span>}
            </div>
            <p className="cyber-oeuvre-cartel">
              <span className="cyber-oeuvre-numero">Coffre {deux(v.n)} · {v.categorie}</span>
              <span className="cyber-oeuvre-titre">{v.titre}</span>
              <span className="cyber-oeuvre-etat">{etat}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
