import Icone from '../Icone.jsx';
import { Cadenas } from './Coffre.jsx';

// Les cinq coffres en éventail, comme les salles du musée (page « Les salles ») : la carte du
// coffre choisi au centre, photo plein cadre et texte posé dessus ; ses voisins en retrait de
// chaque côté ; dessous, la capsule de navigation. L'état est toujours écrit en toutes lettres :
// jamais seulement par l'image (noir et blanc tant que le coffre est scellé) ou la couleur.
const deux = (n) => String(n).padStart(2, '0');
const POSITIONS = { '-2': 'pos-g2', '-1': 'pos-g1', 1: 'pos-d1', 2: 'pos-d2' };

export default function Eventail({ niveaux, dossiers, courant, vedette, onChoisir }) {
  const total = niveaux.length;
  const v = niveaux.find((x) => x.n === vedette);
  if (!v) return null;
  const ouvert = Boolean(dossiers[v.n]);
  const enCours = v.n === courant;
  const etat = ouvert ? 'Ouvert' : enCours ? 'En cours' : 'Scellé';
  const ouverts = niveaux.filter((x) => dossiers[x.n]).length;
  const aller = (pas) => onChoisir(((vedette - 1 + pas + total) % total) + 1);

  return (
    <div className="cyber-eventail-zone">
      <div className="cyber-eventail">
        {niveaux.map((x) => {
          // Éventail circulaire : le coffre 1 a le 5 à sa gauche, comme un carrousel.
          const brut = (((x.n - vedette) % total) + total) % total;
          const ecart = brut > total / 2 ? brut - total : brut;
          const classe = POSITIONS[ecart];
          if (!classe) return null;
          return (
            <button
              key={x.n}
              type="button"
              className={`cyber-carte-arriere ${classe}${dossiers[x.n] ? ' est-ouvert' : ''}`}
              aria-label={`Voir le coffre ${x.n} : ${x.titre}`}
              onClick={() => onChoisir(x.n)}
            >
              {x.visuel && <img src={x.visuel.fichier} alt="" loading="lazy" decoding="async" />}
            </button>
          );
        })}

        <article
          key={v.n}
          className={`cyber-carte-centrale${ouvert ? ' est-ouvert' : ''}`}
          aria-labelledby="cyber-carte-titre"
        >
          <div className="cyber-carte-photo" aria-hidden="true">
            {v.visuel && <img src={v.visuel.fichier} alt="" decoding="async" />}
          </div>
          <div className="cyber-carte-voile" aria-hidden="true" />
          <div className="cyber-carte-controles">
            <button type="button" className="cyber-rond" onClick={() => aller(-1)} aria-label="Coffre précédent">
              <Icone nom="gauche" taille={16} />
            </button>
            <span className={`cyber-pilule${ouvert ? ' est-ouvert' : enCours ? ' est-courant' : ''}`}>
              {ouvert ? <Icone nom="coche" taille={14} /> : <Cadenas ouvert={false} />}
              {etat}
            </span>
            <button type="button" className="cyber-rond" onClick={() => aller(1)} aria-label="Coffre suivant">
              <Icone nom="droite" taille={16} />
            </button>
          </div>
          <div className="cyber-carte-corps">
            <p className="cyber-carte-ligne">
              <span id="cyber-carte-titre" className="cyber-carte-nom">{v.titre}</span>
              <span className="cyber-carte-numero">{deux(v.n)}/{deux(total)}</span>
            </p>
            <p className="cyber-carte-texte">{v.enonce}</p>
            <p className="cyber-carte-meta">
              <span>{v.categorie}</span>
              {ouvert ? (
                <a href={`#dossier-${v.n}`}>Relire le dossier →</a>
              ) : enCours ? (
                <a href={`#titre-coffre-${v.n}`}>Ouvrir le coffre →</a>
              ) : (
                <span>Ouvrez d'abord le coffre {courant}</span>
              )}
            </p>
          </div>
        </article>
      </div>

      {/* La capsule du bas, comme sous l'éventail des salles */}
      <div className="cyber-dock">
        <button type="button" className="cyber-dock-btn" onClick={() => aller(-1)} aria-label="Coffre précédent">
          <Icone nom="gauche" taille={16} />
        </button>
        <span className="cyber-dock-avatar" aria-hidden="true">{deux(v.n)}</span>
        <p className="cyber-dock-texte">
          <strong>Coffre {deux(v.n)} · {v.categorie}</strong>
          <span>{ouverts} ouvert{ouverts > 1 ? 's' : ''} sur {total} · {etat.toLowerCase()}</span>
        </p>
        <button type="button" className="cyber-dock-btn" onClick={() => aller(1)} aria-label="Coffre suivant">
          <Icone nom="droite" taille={16} />
        </button>
      </div>
      <ol className="cyber-points" aria-label="Avancement de l'enquête">
        {niveaux.map((x) => (
          <li
            key={x.n}
            className={`${dossiers[x.n] ? 'est-ouvert' : ''}${x.n === vedette ? ' est-vu' : ''}`}
          >
            <span className="visuellement-cache">
              Coffre {x.n} : {dossiers[x.n] ? 'ouvert' : x.n === courant ? 'en cours' : 'scellé'}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
