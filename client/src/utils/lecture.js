export const texteAffiche = (o, facileALire) => (facileALire && o.facile ? o.facile : o.texte);

// Segments lus à voix haute : le souvenir du Voyageur d'abord (si activé), puis la fiche.
export function segmentsOeuvre(o, { narrateur, facileALire }) {
  const segments = [];
  if (narrateur && o.narration) segments.push(o.narration);
  segments.push(o.annee ? `${o.titre}. En ${o.annee}.` : `${o.titre}.`);
  segments.push(texteAffiche(o, facileALire));
  if (o.origine2026) segments.push(`Origine en 2026. ${o.origine2026}`);
  return segments;
}
