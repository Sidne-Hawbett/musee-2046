import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';

// Easter egg : clin d'œil aux 20 éditions de la Nuit de l'Info (2006 → 2026).
const ANNEES = Array.from({ length: 20 }, (_, i) => 2007 + i);

export default function VingtAns() {
  useTitre('20 ans de Nuit de l’Info');
  const [lumieres, setLumieres] = useState(() => new Set());
  const allumer = (a) => setLumieres((s) => new Set(s).add(a));

  return (
    <div className="conteneur page etroit">
      <p className="surtitre">Salle secrète</p>
      <h1>20 ans de Nuit de l'Info</h1>
      <p className="chapeau">
        Une nuit par an, des étudiants codent jusqu'au matin. Vingt éditions, ça fait vingt nuits
        blanches… et vingt histoires. Allumez les bougies !
      </p>

      <ul className="liste-nue gateau" aria-label="Les 20 éditions">
        {ANNEES.map((a) => (
          <li key={a}>
            <button
              type="button"
              className="bougie"
              aria-pressed={lumieres.has(a)}
              aria-label={`Édition ${a - 2006} (${a})`}
              onClick={() => allumer(a)}
            >
              <span className="bougie-flamme" aria-hidden="true" />
              <span className="bougie-corps" aria-hidden="true" />
              <span className="bougie-numero" aria-hidden="true">{a - 2006}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className={lumieres.size === 20 ? 'chapeau' : 'discret'} role="status">
        {lumieres.size === 20 ? (
          <>Joyeux anniversaire, Nuit de l'Info ! Rendez-vous en 2046 pour la 40<sup>e</sup>.</>
        ) : (
          `${lumieres.size} bougie(s) allumée(s) sur 20.`
        )}
      </p>

      <p><Link to="/">Retour à l'accueil</Link></p>
    </div>
  );
}
