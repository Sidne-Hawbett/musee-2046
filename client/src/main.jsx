import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/planche.css';
import Planche from './components/Planche.jsx';

// Page provisoire de contrôle des planches (phase 2). Remplacée par l'application en phase 3.
function Controle() {
  const [d, setD] = useState(null);
  useEffect(() => {
    document.documentElement.dataset.theme = 'auto';
    Promise.all([fetch('/api/oeuvres'), fetch('/api/salles')])
      .then((r) => Promise.all(r.map((x) => x.json())))
      .then(setD);
  }, []);
  if (!d) return null;
  const [oeuvres, salles] = d;
  return (
    <main className="conteneur page">
      <p className="surtitre">Contrôle du système de design</p>
      <h1>Planches génératives</h1>
      <ul className="liste-nue" style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(13rem, 1fr))' }}>
        {oeuvres.map((o, i) => (
          <li key={o.id}>
            <Planche oeuvre={o} couleur={salles.find((s) => s.id === o.salle).couleur} effacee={i % 9 === 8} />
            <span className="surtitre surtitre-salle" style={{ '--salle': salles.find((s) => s.id === o.salle).couleur, marginTop: '.5rem' }}>
              {o.salle}
            </span>
            {o.titre}
          </li>
        ))}
      </ul>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Controle />
  </StrictMode>,
);
