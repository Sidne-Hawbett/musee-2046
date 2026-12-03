// Contrôle de tout ce que l'espace admin envoie. Rien n'est écrit en base sans passer ici.
export const ID_VALIDE = /^(?=.{1,60}$)[a-z0-9]+(-[a-z0-9]+)*$/;
export const TYPES = ['reel', 'futur', 'jamais'];
export const ANNEE_MIN = 1700;
export const ANNEE_MAX = 2046;

export class Refus extends Error {
  constructor(message, statut = 400, champs = undefined) {
    super(message);
    this.statut = statut;
    this.champs = champs;
  }
}

// Rassemble les erreurs champ par champ : l'interface les place sous chacun d'eux.
function controle(corps) {
  const champs = {};
  const signaler = (champ, message) => { champs[champ] ??= message; };
  const valeur = corps && typeof corps === 'object' ? corps : {};

  function texte(champ, max, { requis = true, source = valeur[champ], nom = champ } = {}) {
    if (source === undefined || source === null || source === '') {
      if (requis) signaler(nom, 'Ce champ est obligatoire.');
      return null;
    }
    if (typeof source !== 'string') {
      signaler(nom, 'Texte attendu.');
      return null;
    }
    const propre = source.replace(/\r\n/g, '\n').trim();
    if (!propre && requis) signaler(nom, 'Ce champ est obligatoire.');
    else if (propre.length > max) signaler(nom, `${max} caractères au maximum.`);
    return propre || null;
  }

  function adresse(nom, source) {
    const url = texte(nom, 500, { source, nom });
    if (!url) return url;
    let lue;
    try { lue = new URL(url); } catch { lue = null; }
    if (lue?.protocol !== 'https:' || /\s/.test(url)) signaler(nom, 'Adresse complète commençant par https://');
    return url;
  }

  function finir(resultat) {
    if (Object.keys(champs).length) throw new Refus('Certains champs sont à corriger.', 400, champs);
    return resultat;
  }

  return { valeur, signaler, texte, adresse, finir };
}

export function validerId(id) {
  if (typeof id !== 'string' || !ID_VALIDE.test(id)) {
    throw new Refus('Identifiant invalide.', 400, { id: 'Lettres sans accent, chiffres et tirets (60 caractères au maximum).' });
  }
  return id;
}

export function validerOeuvre(corps, salleExiste) {
  const c = controle(corps);
  const { valeur, signaler, texte } = c;
  const type = TYPES.includes(valeur.type) ? valeur.type : (signaler('type', 'Choisissez un type.'), null);
  let annee = valeur.annee === '' || valeur.annee === undefined ? null : valeur.annee;
  if (annee !== null && (!Number.isInteger(annee) || annee < ANNEE_MIN || annee > ANNEE_MAX)) {
    signaler('annee', `Une année entre ${ANNEE_MIN} et ${ANNEE_MAX}, ou rien.`);
    annee = null;
  } else if (type === 'jamais' && annee !== null) signaler('annee', 'Une œuvre « jamais réalisé » n\'a pas d\'année.');
  const salle = typeof valeur.salle === 'string' && salleExiste(valeur.salle) ? valeur.salle : (signaler('salle', 'Choisissez une salle existante.'), null);
  const origine2026 = texte('origine2026', 1000, { requis: false });

  const liste = Array.isArray(valeur.sources) ? valeur.sources : [];
  if (liste.length > 10) signaler('sources', '10 sources au maximum.');
  if (!liste.length && (type === 'reel' || origine2026)) signaler('sources', 'Un fait réel doit avoir au moins une source.');
  const sources = liste.slice(0, 10).map((s, i) => ({
    titre: texte(`sources.${i}.titre`, 250, { source: s?.titre, nom: `sources.${i}.titre` }),
    url: c.adresse(`sources.${i}.url`, s?.url),
  }));

  return c.finir({
    titre: texte('titre', 120),
    annee,
    salle,
    type,
    emoji: texte('emoji', 16),
    alt: texte('alt', 500),
    texte: texte('texte', 2000),
    facile: texte('facile', 1500, { requis: false }),
    origine2026,
    narration: texte('narration', 600, { requis: false }),
    sources,
  });
}

// Du texte blanc s'écrit sur la couleur d'une salle : elle doit rester lisible (WCAG AA).
function contrasteAvecBlanc(hex) {
  const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * v + 0.0722 * b + 0.05);
}

export function validerSalle(corps, nombre) {
  const c = controle(corps);
  const { valeur, signaler, texte } = c;
  const couleur = texte('couleur', 7);
  if (couleur && !/^#[0-9a-f]{6}$/i.test(couleur)) signaler('couleur', 'Une couleur au format #1f7a4d.');
  else if (couleur && contrasteAvecBlanc(couleur) < 4.5) signaler('couleur', 'Couleur trop claire : le texte blanc ne s\'y lirait pas.');
  const ordre = valeur.ordre ?? nombre;
  if (!Number.isInteger(ordre) || ordre < 1 || ordre > nombre) signaler('ordre', `Une position entre 1 et ${nombre}.`);
  return c.finir({
    nom: texte('nom', 60),
    sousTitre: texte('sousTitre', 120),
    description: texte('description', 500),
    emoji: texte('emoji', 16),
    couleur,
    speciale: valeur.speciale === true,
    ordre,
  });
}

export function validerCredits(corps) {
  const c = controle(corps);
  return c.finir({
    alt: c.texte('alt', 500),
    credit: c.texte('credit', 200),
    licence: c.texte('licence', 100),
    source: c.adresse('source', c.valeur.source),
  });
}
