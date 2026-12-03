/*
 * Le symbole du musée : une façade (fronton, quatre colonnes, socle) et, dans le fronton, une
 * petite horloge bleue pour le voyage dans le temps. Toujours décoratif : le nom est écrit à
 * côté, ou porté par le lien. Le même dessin est repris dans public/favicon.svg et dans
 * l'écran de démarrage d'index.html, qui précèdent React.
 */
export default function Symbole({ taille = 40, className = '' }) {
  return (
    <svg className={`symbole ${className}`.trim()} viewBox="0 0 64 64" width={taille} height={taille} aria-hidden="true" focusable="false">
      <rect className="symbole-fond" width="64" height="64" rx="14" fill="#141414" />
      <path d="M10 25 32 12 54 25Z" fill="none" stroke="#f4f4f2" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="32" cy="20.5" r="3.2" fill="#4fb3ff" />
      <path d="M17 30v17M27 30v17M37 30v17M47 30v17" stroke="#f4f4f2" strokeWidth="4" strokeLinecap="round" />
      <path d="M11 52.5h42" stroke="#f4f4f2" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
