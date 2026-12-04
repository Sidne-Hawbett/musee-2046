import { contrasteEffectif, mouvementReduitEffectif, useReglages } from '../../stores/reglages.js';

// Coffre-fort d'archives en SVG, purement décoratif (l'état est toujours dit en texte à côté).
// états : scelle | essai (le cadran tourne) | echec (secousse) | ouvert (la porte pivote).
// En mouvement réduit ou contraste élevé : aucune animation, seulement l'état final.
const GRADUATIONS = Array.from({ length: 24 }, (_, i) => i * 15);
const BOULONS = [[14, 14], [134, 14], [14, 134], [134, 134]];

export default function Coffre({ etat = 'scelle', numero }) {
  const anime = useReglages((s) => !mouvementReduitEffectif(s) && !contrasteEffectif(s));

  return (
    <div className={`coffre coffre-${etat}${anime ? ' coffre-anime' : ''}`} aria-hidden="true">
      <svg className="coffre-corps" viewBox="0 0 200 200" focusable="false">
        <rect className="coffre-caisse" x="8" y="8" width="184" height="176" />
        <rect className="coffre-pied" x="22" y="184" width="26" height="10" />
        <rect className="coffre-pied" x="152" y="184" width="26" height="10" />
        {/* L'intérieur : des dossiers rangés, et la lumière des souvenirs */}
        <rect className="coffre-fond" x="26" y="26" width="148" height="148" />
        <rect className="coffre-lueur" x="26" y="26" width="148" height="148" />
        <g className="coffre-dossiers">
          <rect x="44" y="62" width="112" height="16" />
          <rect x="50" y="88" width="100" height="16" />
          <rect x="40" y="114" width="120" height="16" />
          <rect x="56" y="140" width="88" height="16" />
        </g>
      </svg>

      <div className="coffre-porte">
        <svg viewBox="0 0 148 148" focusable="false">
          <rect className="coffre-battant" x="1" y="1" width="146" height="146" />
          <rect className="coffre-moulure" x="9" y="9" width="130" height="130" />
          {BOULONS.map(([x, y]) => <circle key={`${x}-${y}`} className="coffre-boulon" cx={x} cy={y} r="3.5" />)}
          <g className="coffre-cadran">
            <circle className="coffre-cadran-disque" cx="74" cy="74" r="34" />
            {GRADUATIONS.map((a) => (
              <line key={a} className="coffre-graduation" x1="74" y1="43" x2="74" y2={a % 90 === 0 ? 51 : 47} transform={`rotate(${a} 74 74)`} />
            ))}
            <circle className="coffre-cadran-centre" cx="74" cy="74" r="9" />
            <line className="coffre-aiguille" x1="74" y1="74" x2="74" y2="50" />
          </g>
          <line className="coffre-poignee" x1="122" y1="58" x2="122" y2="90" />
          <circle className="coffre-voyant" cx="122" cy="30" r="5" />
          {numero && <text className="coffre-numero" x="18" y="132">{String(numero).padStart(2, '0')}</text>}
        </svg>
      </div>
    </div>
  );
}

// Petit cadenas pour la progression, ouvert ou fermé.
export function Cadenas({ ouvert }) {
  return (
    <svg className="cadenas" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path d={ouvert ? 'M7 11V7a5 5 0 0 1 9.6-2' : 'M7 11V7a5 5 0 0 1 10 0v4'} />
      <rect x="4" y="11" width="16" height="10" />
      <line x1="12" y1="15" x2="12" y2="17" />
    </svg>
  );
}
