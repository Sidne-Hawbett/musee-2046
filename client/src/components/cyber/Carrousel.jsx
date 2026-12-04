import { parallaxeActive, useReglages } from '../../stores/reglages.js';
import Coffre from './Coffre.jsx';

// La rangée des coffres, comme des tableaux accrochés dans la salle : un éventail centré,
// les coffres inclinés vers le milieu, celui en cours avancé vers le visiteur. La profondeur
// suit le réglage « effet de
// profondeur » du musée (coupée en mouvement réduit et en contraste élevé) : sinon, une
// simple rangée à plat. L'état de chaque coffre est toujours écrit en toutes lettres.
export default function Carrousel({ niveaux, dossiers, courant }) {
  const profondeur = useReglages(parallaxeActive);
  const milieu = (niveaux.length + 1) / 2; // la rangée est centrée, éventail symétrique

  return (
    <ol className={`cyber-carrousel${profondeur ? ' est-3d' : ''}`} aria-label="Les coffres de la mission">
      {niveaux.map((v) => {
        const ouvert = Boolean(dossiers[v.n]);
        const enCours = v.n === courant;
        const d = v.n - milieu;
        const etat = ouvert ? 'Ouvert' : enCours ? 'En cours' : 'Scellé';
        return (
          <li
            key={v.n}
            className={`cyber-vitrine${ouvert ? ' est-ouvert' : ''}${enCours ? ' est-courant' : ''}`}
            style={{ '--d': d, '--abs': Math.abs(d), zIndex: enCours ? 20 : 10 - Math.ceil(Math.abs(d)) }}
            aria-current={enCours ? 'step' : undefined}
          >
            <div className="cyber-vitrine-image"><Coffre etat={ouvert ? 'ouvert' : 'scelle'} numero={v.n} /></div>
            <div className="cyber-vitrine-cartel">
              <span className="cyber-vitrine-titre">Coffre {v.n}</span>
              <span className="cyber-vitrine-cat">{v.categorie}</span>
              <span className="cyber-vitrine-etat">{etat}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
