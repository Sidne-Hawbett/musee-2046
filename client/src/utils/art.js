// Planches génératives : une composition géométrique déterministe par œuvre, tirée de son
// identifiant et de la couleur de sa salle. Aucun fichier image : tout est dessiné en SVG.

export const LARGEUR = 400;
export const HAUTEUR = 300;

const MARINE = '#0e1726';
const PAPIER = '#f5f0e6';
const LAITON = '#b08d57';

// Empreinte FNV-1a puis générateur mulberry32 : même identifiant, même planche.
function empreinte(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateur(graine) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function melange(a, b, part) {
  const n = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(n(a, i) * (1 - part) + n(b, i) * part).toString(16).padStart(2, '0'))
    .join('')}`;
}

const rect = (x, y, width, height, fill, reste) => ['rect', { x, y, width, height, fill, ...reste }];
const disque = (cx, cy, r, fill, reste) => ['circle', { cx, cy, r, fill, ...reste }];
const anneau = (cx, cy, r, stroke, strokeWidth, reste) => [
  'circle', { cx, cy, r, fill: 'none', stroke, strokeWidth, ...reste },
];
const trait = (x1, y1, x2, y2, stroke, strokeWidth, reste) => ['line', { x1, y1, x2, y2, stroke, strokeWidth, ...reste }];

const MOTIFS = {
  // Arcs concentriques
  arcs({ r, c, tirets }) {
    const cx = r() < 0.5 ? 60 + r() * 60 : 280 + r() * 60;
    const cy = 150 + r() * 80;
    const f = [rect(0, 0, LARGEUR, HAUTEUR, c.sombre)];
    const pas = 24 + r() * 12;
    for (let i = 12; i >= 1; i--) {
      const teinte = [c.base, c.clair, LAITON][i % 3];
      f.push(anneau(cx, cy, i * pas, teinte, i % 3 === 0 ? 9 : 2.5, { opacity: 0.95 - i * 0.035, ...tirets }));
    }
    f.push(disque(cx, cy, pas * 0.9, PAPIER));
    f.push(disque(LARGEUR - cx + r() * 30 - 15, 55 + r() * 40, 9 + r() * 8, LAITON));
    return f;
  },

  // Disque solaire et horizon
  horizon({ r, c, tirets }) {
    const h = 165 + r() * 35;
    const x = 110 + r() * 180;
    const rayon = 55 + r() * 30;
    const f = [
      rect(0, 0, LARGEUR, h, c.base),
      disque(x, h - rayon * 0.35, rayon, PAPIER),
      anneau(x, h - rayon * 0.35, rayon + 18, LAITON, 1.5, tirets),
      anneau(x, h - rayon * 0.35, rayon + 40, PAPIER, 0.75, { opacity: 0.45, ...tirets }),
      rect(0, h, LARGEUR, HAUTEUR - h, MARINE),
      trait(0, h, LARGEUR, h, LAITON, 2),
    ];
    for (let i = 0; i < 9; i++) {
      const y = h + 8 + i * i * 1.5 + i * 5;
      const l = rayon * 2.1 - i * 13 + r() * 18;
      f.push(rect(x - l / 2, y, Math.max(l, 14), 2.5 + i * 0.35, i % 2 ? c.clair : PAPIER, { opacity: 0.75 - i * 0.06 }));
    }
    return f;
  },

  // Champ de bandes verticales
  champ({ r, c, tirets }) {
    const teintes = [c.sombre, c.base, c.clair, MARINE, c.base, PAPIER];
    const f = [rect(0, 0, LARGEUR, HAUTEUR, c.sombre)];
    let x = 0;
    let i = Math.floor(r() * 6);
    while (x < LARGEUR) {
      const l = 14 + r() * 62;
      f.push(rect(x, 0, l + 0.5, HAUTEUR, teintes[i % teintes.length], { opacity: teintes[i % teintes.length] === PAPIER ? 0.82 : 1 }));
      x += l;
      i++;
    }
    const y = 70 + r() * 70;
    const x0 = 70 + r() * 110;
    f.push(rect(x0, y, 150, 110, MARINE, { opacity: 0.9 }));
    f.push(rect(x0 + 10, y + 10, 130, 90, 'none', { stroke: LAITON, strokeWidth: 1.5, ...tirets }));
    f.push(disque(x0 + 40 + r() * 70, y + 55, 20 + r() * 12, c.clair));
    return f;
  },

  // Trame de points
  trame({ r, c, tirets }) {
    const fx = 70 + r() * 260;
    const fy = 60 + r() * 160;
    const f = [rect(0, 0, LARGEUR, HAUTEUR, c.base)];
    for (let ligne = 0; ligne < 10; ligne++) {
      for (let col = 0; col < 13; col++) {
        const x = 20 + col * 30;
        const y = 15 + ligne * 30;
        const d = Math.hypot(x - fx, y - fy);
        const taille = Math.max(1.4, 12 - d / 24);
        f.push(disque(x, y, taille, d < 70 ? PAPIER : c.clair, { opacity: d < 70 ? 1 : 0.8 }));
      }
    }
    f.push(anneau(fx, fy, 78, MARINE, 10));
    f.push(anneau(fx, fy, 92, LAITON, 1.5, tirets));
    return f;
  },

  // Orbites
  orbite({ r, c, tirets }) {
    const cx = 170 + r() * 80;
    const cy = 130 + r() * 40;
    const penche = -35 + r() * 70;
    const f = [rect(0, 0, LARGEUR, HAUTEUR, MARINE)];
    for (let i = 0; i < 26; i++) f.push(disque(r() * LARGEUR, r() * HAUTEUR, r() * 1.4 + 0.5, PAPIER, { opacity: 0.55 }));
    f.push(disque(cx, cy, 52 + r() * 16, c.base));
    f.push(disque(cx - 16, cy - 16, 28, c.clair, { opacity: 0.6 }));
    for (let i = 0; i < 3; i++) {
      const rx = 100 + i * 42;
      const ry = rx * (0.28 + r() * 0.14);
      const angle = penche + i * 9;
      f.push(['ellipse', { cx, cy, rx, ry, fill: 'none', stroke: i === 1 ? LAITON : PAPIER, strokeWidth: i === 1 ? 2 : 0.9, opacity: i === 1 ? 1 : 0.6, transform: `rotate(${angle} ${cx} ${cy})`, ...tirets }]);
      const t = r() * Math.PI * 2;
      const a = (angle * Math.PI) / 180;
      const px = rx * Math.cos(t);
      const py = ry * Math.sin(t);
      f.push(disque(cx + px * Math.cos(a) - py * Math.sin(a), cy + px * Math.sin(a) + py * Math.cos(a), 5 + r() * 6, i === 1 ? PAPIER : LAITON));
    }
    return f;
  },

  // Bandes diagonales
  diagonales({ r, c, tirets }) {
    const f = [rect(0, 0, LARGEUR, HAUTEUR, c.clair)];
    const sens = r() < 0.5 ? 1 : -1;
    const teintes = [c.base, MARINE, c.sombre, LAITON, c.base, PAPIER];
    let x = -330;
    let i = Math.floor(r() * 6);
    while (x < 720) {
      const l = teintes[i % 6] === LAITON ? 7 : 24 + r() * 56;
      f.push(['polygon', { points: `${x},-10 ${x + l + 0.5},-10 ${x + l + 0.5 - sens * 310},310 ${x - sens * 310},310`, fill: teintes[i % 6] }]);
      x += l;
      i++;
    }
    const cx = 120 + r() * 160;
    const cy = 100 + r() * 80;
    f.push(disque(cx, cy, 66, PAPIER));
    f.push(anneau(cx, cy, 50, c.sombre, 1.5, tirets));
    f.push(disque(cx, cy, 24, c.base));
    return f;
  },
};

const NOMS = Object.keys(MOTIFS);

// Renvoie { motif, formes } : formes = liste de [balise SVG, attributs].
export function composer(oeuvre, couleur = '#2f6f80') {
  const graine = empreinte(oeuvre.id);
  const r = generateur(graine);
  const motif = NOMS[Math.floor(r() * NOMS.length)];
  const c = { base: couleur, sombre: melange(couleur, MARINE, 0.6), clair: melange(couleur, PAPIER, 0.5) };
  // « Jamais réalisé » : les tracés restent en pointillés.
  const tirets = oeuvre.type === 'jamais' ? { strokeDasharray: '7 7' } : {};
  return { motif, formes: MOTIFS[motif]({ r, c, tirets }) };
}
