// Questions du quiz de sortie. Cinq questions par partie, tirées au hasard : une question écrite à la
// main et quatre construites à partir des fiches du musée (aucun fait n'est ajouté).

const ECRITES = [
  {
    oeuvre: 'ignition-fusion-nif',
    q: "Quelle réaction a produit plus d'énergie qu'elle n'en a reçu au laboratoire NIF en 2022 ?",
    bonne: 'La fusion',
    autres: ['La fission', 'La combustion', 'La photosynthèse'],
    explication: "L'« ignition » de fusion a libéré 3,15 MJ pour 2,05 MJ apportés par les lasers.",
  },
  {
    oeuvre: 'nobel-microcredit',
    q: 'Qui a reçu le prix Nobel de la paix en 2006 pour le microcrédit ?',
    bonne: 'Muhammad Yunus',
    autres: ['Barack Obama', 'Malala Yousafzai', 'Al Gore'],
    explication: 'Muhammad Yunus et la Grameen Bank, au Bangladesh.',
  },
  {
    oeuvre: 'vaccins-arn',
    q: 'Que fait un vaccin à ARN messager ?',
    bonne: "Il donne à nos cellules la recette d'une protéine du virus",
    autres: ['Il injecte le virus entier', 'Il remplace notre ADN', 'Il tue directement le virus'],
    explication: "Nos cellules fabriquent une protéine inoffensive du virus et entraînent ainsi l'immunité.",
  },
  {
    oeuvre: 'ingenuity-mars',
    q: 'Quel engin a réalisé en 2021 le premier vol motorisé sur une autre planète ?',
    bonne: 'Ingenuity',
    autres: ['Perseverance', 'Curiosity', 'Voyager'],
    explication: 'Ingenuity, un hélicoptère de 1,8 kg, a volé 72 fois sur Mars.',
  },
  {
    oeuvre: 'teleportation',
    q: 'Dans le musée, quelle invention de la science-fiction reste impossible pour un humain ?',
    bonne: 'La téléportation',
    autres: ['Le visiophone', 'Le taxi volant', "L'appel vidéo"],
    explication: "On sait téléporter l'état d'une particule, pas un être humain.",
  },
];

const TYPES = { reel: 'Réel', futur: 'Futur plausible', jamais: 'Jamais réalisé' };

export const NOMBRE_QUESTIONS = 5;

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

export function melanger(liste) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

const premierePhrase = (texte = '') => texte.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü«])/)[0];

// Une œuvre pas encore vue récemment, si possible.
function choisir(candidates, prises, vues) {
  const libres = candidates.filter((o) => !prises.has(o.id));
  const neuves = libres.filter((o) => !vues.has(o.id));
  return auHasard(neuves.length ? neuves : libres);
}

const reelle = (o) => o.type === 'reel' && o.annee >= 2006;
// Un titre qui contient une année donnerait la réponse.
const sansMillesime = (o) => !/(19|20)\d\d/.test(o.titre);

const FABRIQUES = {
  ecrite({ prises, vues }) {
    const libres = ECRITES.filter((e) => !prises.has(e.oeuvre));
    const neuves = libres.filter((e) => !vues.has(e.oeuvre));
    const e = auHasard(neuves.length ? neuves : libres);
    return e && { oeuvre: e.oeuvre, theme: 'Culture', q: e.q, bonne: e.bonne, choix: melanger([e.bonne, ...e.autres]), explication: e.explication };
  },

  annee({ oeuvres, prises, vues }) {
    const o = choisir(oeuvres.filter((x) => reelle(x) && sansMillesime(x)), prises, vues);
    if (!o) return null;
    const proches = [-6, -4, -3, -2, 2, 3, 4, 6].map((d) => o.annee + d).filter((a) => a >= 2006 && a <= 2026);
    const choix = [o.annee, ...melanger(proches).slice(0, 3)].sort((a, b) => a - b).map(String);
    return { oeuvre: o.id, theme: 'Chronologie', q: `En quelle année situe-t-on « ${o.titre} » ?`, bonne: String(o.annee), choix, explication: premierePhrase(o.texte) };
  },

  quelle({ oeuvres, prises, vues }) {
    const candidates = oeuvres.filter((x) => reelle(x) && sansMillesime(x));
    const o = choisir(candidates, prises, vues);
    if (!o) return null;
    const autres = melanger(candidates.filter((x) => Math.abs(x.annee - o.annee) > 1)).slice(0, 3);
    if (autres.length < 3) return null;
    return { oeuvre: o.id, theme: 'Chronologie', q: `Laquelle de ces réussites date de ${o.annee} ?`, bonne: o.titre, choix: melanger([o, ...autres]).map((x) => x.titre), explication: premierePhrase(o.texte) };
  },

  salle({ oeuvres, salles, prises, vues }) {
    const o = choisir(oeuvres.filter((x) => salles.some((s) => s.id === x.salle)), prises, vues);
    if (!o) return null;
    const bonne = salles.find((s) => s.id === o.salle).nom;
    const autres = melanger(salles.filter((s) => s.id !== o.salle)).slice(0, 3).map((s) => s.nom);
    return { oeuvre: o.id, theme: 'Les salles', q: `Dans quelle salle trouve-t-on « ${o.titre} » ?`, bonne, choix: melanger([bonne, ...autres]), explication: premierePhrase(o.texte) };
  },

  statut({ oeuvres, prises, vues }) {
    // On tire d'abord le statut : sinon « jamais réalisé » ne sortirait presque jamais.
    const type = auHasard(Object.keys(TYPES).filter((t) => oeuvres.some((o) => o.type === t)));
    const o = choisir(oeuvres.filter((x) => x.type === type), prises, vues);
    if (!o) return null;
    return { oeuvre: o.id, theme: 'Réel ou futur ?', q: `Au musée, « ${o.titre} », c'est…`, bonne: TYPES[o.type], choix: Object.values(TYPES), explication: premierePhrase(o.texte) };
  },
};

/** Une nouvelle partie. « dejaVues » : identifiants des œuvres des parties récentes. */
export function nouvellePartie(oeuvres, salles, dejaVues = []) {
  const contexte = { oeuvres, salles, prises: new Set(), vues: new Set(dejaVues) };
  return melanger(Object.keys(FABRIQUES))
    .map((sorte) => {
      const question = FABRIQUES[sorte](contexte);
      if (question) contexte.prises.add(question.oeuvre);
      return question;
    })
    .filter(Boolean)
    .slice(0, NOMBRE_QUESTIONS);
}
