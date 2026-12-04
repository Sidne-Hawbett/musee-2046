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
  // Espace admin
  tableau: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  cadre: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5a1 1 0 102 0 1 1 0 00-2 0',
  salles: 'M3 20h18M5 20V9l7-5 7 5v11M10 20v-6h4v6',
  journal: 'M12 7v5l3.5 2M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z',
  personne: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5',
  recherche: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20',
  externe: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  poubelle: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  poignee: 'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1',
  monter: 'M12 19V6M6 12l6-6 6 6',
  descendre: 'M12 5v13M6 12l6 6 6-6',
  sortie: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  crayon: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  clavier: 'M2.5 6.5h19v11h-19zM6 10h.2M10 10h.2M14 10h.2M18 10h.2M7.5 14h9',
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
