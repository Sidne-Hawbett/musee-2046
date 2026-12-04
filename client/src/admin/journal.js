// Lire une ligne du journal : ce qu'elle désigne, son icône, il y a combien de temps.

export const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const dateComplete = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

// « il y a 5 min » ; au-delà d'une semaine, la date.
export function ilYA(date, maintenant = Date.now()) {
  const secondes = Math.round((maintenant - new Date(date).getTime()) / 1000);
  if (secondes < 60) return 'à l\'instant';
  if (secondes < 3600) return `il y a ${Math.floor(secondes / 60)} min`;
  if (secondes < 86400) return `il y a ${Math.floor(secondes / 3600)} h`;
  const jours = Math.floor(secondes / 86400);
  if (jours <= 7) return `il y a ${jours} jour${jours > 1 ? 's' : ''}`;
  return `le ${new Date(date).toLocaleDateString('fr-FR', { dateStyle: 'medium' })}`;
}

export const estConnexion = (j) => j.action.endsWith('connexion');

export function iconeDe({ action }) {
  if (action.endsWith('connexion')) return 'sortie';
  if (action.endsWith('supprimée')) return 'poubelle';
  if (action.endsWith('créée')) return 'plus';
  if (action.startsWith('photo') || action.startsWith('crédits')) return 'cadre';
  if (action.endsWith('changé')) return 'personne';
  return 'crayon';
}

// Ce que désigne la ligne : son nom et, s'il existe encore, un lien.
export function cibleDe({ action, cible }, { oeuvres, salles, epoques }) {
  const [genre, id] = cible.includes('/') ? cible.split('/') : [action.startsWith('salle') ? 'salles' : action.startsWith('œuvre') ? 'oeuvres' : null, cible];
  const liste = { oeuvres, salles, epoques }[genre];
  if (!liste) return { nom: cible };
  const element = liste.find((e) => e.id === id);
  return element ? { nom: element.titre ?? element.nom, vers: `/admin/${genre}/${id}` } : { nom: id };
}
