// Les règles du compte admin, les mêmes dans la page et sur le serveur (qui les revérifie).
export const MOT_DE_PASSE_MIN = 12;
export const MOT_DE_PASSE_MAX = 200;

export const REGLE_IDENTIFIANT = '3 à 32 caractères : lettres, chiffres, tiret';

// Majuscules et espaces autour sont ignorés : l'identifiant est gardé en minuscules.
export const normaliserIdentifiant = (texte) => String(texte).trim().toLowerCase();
export const identifiantValide = (texte) => /^[a-z0-9-]{3,32}$/.test(normaliserIdentifiant(texte));

export const controlesMotDePasse = (nouveau, actuel, identifiant) => [
  { cle: 'longueur', libelle: `${MOT_DE_PASSE_MIN} caractères au moins`, juste: nouveau.length >= MOT_DE_PASSE_MIN },
  { cle: 'different', libelle: 'différent de l\'actuel', juste: nouveau !== '' && nouveau !== actuel },
  { cle: 'nom', libelle: 'pas l\'identifiant', juste: nouveau !== '' && normaliserIdentifiant(nouveau) !== normaliserIdentifiant(identifiant) },
];

export function refusNouveauMotDePasse(nouveau, actuel, identifiant) {
  if (nouveau.length > MOT_DE_PASSE_MAX) return `${MOT_DE_PASSE_MAX} caractères au maximum.`;
  const manque = controlesMotDePasse(nouveau, actuel, identifiant).find((c) => !c.juste);
  if (!manque) return null;
  return {
    longueur: `Au moins ${MOT_DE_PASSE_MIN} caractères.`,
    different: 'Choisissez un mot de passe différent de l\'actuel.',
    nom: 'Le mot de passe ne peut pas être l\'identifiant.',
  }[manque.cle];
}

// Force estimée, en quatre paliers : la longueur et la variété des signes. Un mot de passe trop
// court ou répétitif reste « Faible ».
export const FORCES = ['Faible', 'Moyen', 'Bon', 'Excellent'];
export function force(motDePasse) {
  if (!motDePasse) return 0;
  const familles = [[/[a-z]/, 26], [/[A-Z]/, 26], [/\d/, 10], [/[^a-zA-Z\d]/, 30]];
  const choix = familles.reduce((n, [motif, taille]) => n + (motif.test(motDePasse) ? taille : 0), 0);
  const differents = new Set(motDePasse).size;
  if (motDePasse.length < MOT_DE_PASSE_MIN || differents < 6) return 1;
  const bits = Math.min(motDePasse.length, differents * 2) * Math.log2(choix);
  return bits < 65 ? 2 : bits < 95 ? 3 : 4;
}

// 20 signes tirés au hasard, sans ceux qui se confondent (0 O, 1 l I).
export function genererMotDePasse() {
  const familles = ['abcdefghijkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '-_.!?#%+='];
  const alphabet = familles.join('');
  const limite = 256 - (256 % alphabet.length); // sans favoriser le début de l'alphabet
  for (;;) {
    const signes = [...crypto.getRandomValues(new Uint8Array(40))].filter((o) => o < limite).slice(0, 20).map((o) => alphabet[o % alphabet.length]);
    if (signes.length === 20 && familles.every((f) => signes.some((s) => f.includes(s)))) return signes.join('');
  }
}
