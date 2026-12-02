import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/inter/index.css';

// Point d'entrée provisoire : le musée React est reconstruit phase par phase (voir PLAN-REACT.md).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <main style={{ fontFamily: "'Source Serif 4 Variable', serif", padding: '2rem' }}>
      <h1>Musée 2046</h1>
      <p>Reconstruction en cours.</p>
    </main>
  </StrictMode>,
);
