// Modifications du contenu : œuvres, salles et crédits des photos. Chaque fonction reçoit des
// valeurs déjà vérifiées et laisse la base cohérente.
import { db, lireOeuvre } from '../db.js';
import { Refus } from './validation.js';

const json = (x) => (x ? JSON.stringify(x) : null);
const ligne = (table, id) => db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
export const salleExiste = (id) => Boolean(ligne('salles', id));
export const nombreSalles = () => db.prepare('SELECT COUNT(*) AS n FROM salles').get().n;

function exister(table, id, message) {
  const trouve = ligne(table, id);
  if (!trouve) throw new Refus(message, 404);
  return trouve;
}

const dejaPris = () => new Refus('Cet identifiant est déjà pris.', 409, { id: 'Cet identifiant est déjà pris.' });

// Les listes d'œuvres par année (frise, « une année par an ») suivent les fiches.
function ranger(id, annee) {
  const maj = db.prepare('UPDATE annees SET oeuvres = ? WHERE annee = ?');
  for (const a of db.prepare('SELECT annee, oeuvres FROM annees').all()) {
    const liste = JSON.parse(a.oeuvres);
    const voulu = a.annee === annee;
    if (voulu === liste.includes(id)) continue;
    maj.run(JSON.stringify(voulu ? [...liste, id] : liste.filter((x) => x !== id)), a.annee);
  }
  // « Les origines » commencent à la plus ancienne œuvre du musée.
  const premiere = db.prepare('SELECT MIN(annee) AS annee FROM oeuvres WHERE annee < 2006').get().annee;
  if (premiere) db.prepare("UPDATE epoques SET debut = ? WHERE id = 'origines'").run(premiere);
}

export const creerOeuvre = db.transaction((id, o) => {
  if (ligne('oeuvres', id)) throw dejaPris();
  db.prepare(`
    INSERT INTO oeuvres (id, titre, annee, salle, type, emoji, alt, texte, facile, origine2026, sources, narration)
    VALUES (@id, @titre, @annee, @salle, @type, @emoji, @alt, @texte, @facile, @origine2026, @sources, @narration)
  `).run({ ...o, id, sources: JSON.stringify(o.sources) });
  ranger(id, o.annee);
  return lireOeuvre(id);
});

export const modifierOeuvre = db.transaction((id, o) => {
  const ancienne = exister('oeuvres', id, 'Œuvre introuvable.');
  // La photo, la visite guidée et les liens entre œuvres ne passent pas par ce formulaire.
  const image = ancienne.image ? { ...JSON.parse(ancienne.image), ...(o.alt !== ancienne.alt ? { alt: o.alt } : {}) } : null;
  db.prepare(`
    UPDATE oeuvres SET titre = @titre, annee = @annee, salle = @salle, type = @type, emoji = @emoji, alt = @alt,
      texte = @texte, facile = @facile, origine2026 = @origine2026, sources = @sources, narration = @narration, image = @image
    WHERE id = @id
  `).run({ ...o, id, sources: JSON.stringify(o.sources), image: json(image) });
  if (ancienne.annee !== o.annee) ranger(id, o.annee);
  return lireOeuvre(id);
});

// Plusieurs œuvres changent de salle d'un coup : toutes, ou aucune.
export const deplacerOeuvres = db.transaction((ids, salle) => {
  if (!salleExiste(salle)) throw new Refus('Choisissez une salle existante.', 400, { salle: 'Choisissez une salle existante.' });
  const maj = db.prepare('UPDATE oeuvres SET salle = ? WHERE id = ?');
  const deplacees = ids.filter((id) => exister('oeuvres', id, 'Œuvre introuvable.').salle !== salle);
  deplacees.forEach((id) => maj.run(salle, id));
  return deplacees;
});

// Ce que la suppression d'une œuvre emportera : ses votes et les liens d'autres œuvres vers elle.
export function consequencesOeuvre(id) {
  exister('oeuvres', id, 'Œuvre introuvable.');
  const votes = db.prepare('SELECT total FROM votes WHERE oeuvre_id = ?').get(id)?.total ?? 0;
  const suites = db.prepare('SELECT COUNT(*) AS n FROM oeuvres WHERE suite_de = ?').get(id).n;
  const menent = db.prepare('SELECT mene_a FROM oeuvres WHERE mene_a IS NOT NULL').all()
    .filter((o) => JSON.parse(o.mene_a).oeuvres?.includes(id)).length;
  return { votes, liens: suites + menent };
}

export const supprimerOeuvre = db.transaction((id) => {
  exister('oeuvres', id, 'Œuvre introuvable.');
  db.prepare('DELETE FROM oeuvres WHERE id = ?').run(id);
  db.prepare('DELETE FROM votes WHERE oeuvre_id = ?').run(id);
  // Les liens qui menaient à elle disparaissent avec elle.
  db.prepare('UPDATE oeuvres SET suite_de = NULL WHERE suite_de = ?').run(id);
  const maj = db.prepare('UPDATE oeuvres SET mene_a = ? WHERE id = ?');
  for (const o of db.prepare('SELECT id, mene_a FROM oeuvres WHERE mene_a IS NOT NULL').all()) {
    const lien = JSON.parse(o.mene_a);
    if (!lien.oeuvres?.includes(id)) continue;
    const reste = lien.oeuvres.filter((x) => x !== id);
    maj.run(reste.length ? JSON.stringify({ ...lien, oeuvres: reste }) : null, o.id);
  }
  ranger(id, null);
});

// Replace une salle à la position voulue et renumérote les autres.
function placer(id, position) {
  const ids = db.prepare('SELECT id FROM salles ORDER BY ordre').all().map((s) => s.id).filter((x) => x !== id);
  ids.splice(position - 1, 0, id);
  const maj = db.prepare('UPDATE salles SET ordre = ? WHERE id = ?');
  ids.forEach((x, ordre) => maj.run(ordre, x));
}

export const creerSalle = db.transaction((id, { ordre, ...s }) => {
  if (salleExiste(id)) throw dejaPris();
  db.prepare(`
    INSERT INTO salles (id, ordre, nom, sous_titre, description, emoji, couleur, speciale)
    VALUES (@id, @ordre, @nom, @sousTitre, @description, @emoji, @couleur, @speciale)
  `).run({ ...s, id, ordre, speciale: s.speciale ? 1 : 0 });
  placer(id, ordre);
});

export const modifierSalle = db.transaction((id, { ordre, ...s }) => {
  exister('salles', id, 'Salle introuvable.');
  db.prepare(`
    UPDATE salles SET nom = @nom, sous_titre = @sousTitre, description = @description, emoji = @emoji,
      couleur = @couleur, speciale = @speciale WHERE id = @id
  `).run({ ...s, id, speciale: s.speciale ? 1 : 0 });
  placer(id, ordre);
});

export const supprimerSalle = db.transaction((id) => {
  exister('salles', id, 'Salle introuvable.');
  const n = db.prepare('SELECT COUNT(*) AS n FROM oeuvres WHERE salle = ?').get(id).n;
  if (n) throw new Refus(`Cette salle contient encore ${n} œuvre${n > 1 ? 's' : ''} : déplacez-les ou supprimez-les d'abord.`, 409);
  db.prepare('DELETE FROM salles WHERE id = ?').run(id);
});

const TABLES = { oeuvres: 'Œuvre introuvable.', salles: 'Salle introuvable.', epoques: 'Époque introuvable.' };
export const GENRES = Object.keys(TABLES);

export const lireImage = (genre, id) => {
  const { image } = exister(genre, id, TABLES[genre]);
  return image ? JSON.parse(image) : null;
};

// Une nouvelle photo (fichier donné) repart sans cadrage ; sinon seuls les crédits changent.
export const ecrireImage = db.transaction((genre, id, credits, fichier) => {
  const ancienne = lireImage(genre, id);
  const { fichier: nom, cadrage } = ancienne ?? {};
  const image = { fichier: fichier ?? nom, ...credits, ...(!fichier && cadrage ? { cadrage } : {}) };
  db.prepare(`UPDATE ${genre} SET image = ? WHERE id = ?`).run(JSON.stringify(image), id);
  // Le texte de remplacement d'une œuvre décrit sa photo.
  if (genre === 'oeuvres') db.prepare('UPDATE oeuvres SET alt = ? WHERE id = ?').run(credits.alt, id);
  return image;
});
