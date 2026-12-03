// Petit jeu d'icônes au trait, toujours décoratives : le libellé est porté par le bouton.
const TRACES = {
  gauche: 'M15 5l-7 7 7 7',
  droite: 'M9 5l7 7-7 7',
  fleche: 'M4 12h16M14 6l6 6-6 6',
  fermer: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  moins: 'M5 12h14',
  pleinEcran: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  quitterEcran: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  sousTitres: 'M3 5h18v14H3zM7 11h4M13 11h4M7 15h7M16 15h1',
  audio: 'M4 9.5v5h4l5 4.5V5L8 9.5zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12',
  stop: 'M6 6h12v12H6z',
  lecture: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4.5v5M6 14.5v5',
  fiche: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  accessibilite: 'M12 5.6a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM4.5 8.2c5 1.4 10 1.4 15 0M9.5 9.5V14l-2 7.5M14.5 9.5V14l2 7.5M9.5 14h5',
  coche: 'M4 12.5l5 5L20 6.5',
  alerte: 'M12 4L2.5 20h19zM12 10v4.5M12 17.2v.3',
  oeil: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  oeilBarre: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4 20L20 4',
};

export default function Icone({ nom, taille = 20 }) {
  return (
    <svg
      className="icone"
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRACES[nom]} />
    </svg>
  );
}
