// Accès sûr au stockage du navigateur : il peut être bloqué (navigation privée, réglages).
// zone 'local' (par défaut) : gardé d'une visite à l'autre ; 'session' : seulement pour cet
// onglet, effacé quand on le ferme.
const zoneDe = (zone) => (zone === 'session' ? sessionStorage : localStorage);

export function lireStockage(cle, defaut, zone = 'local') {
  try {
    const brut = zoneDe(zone).getItem(cle);
    return brut ? JSON.parse(brut) : defaut;
  } catch {
    return defaut;
  }
}

export function ecrireStockage(cle, valeur, zone = 'local') {
  try {
    zoneDe(zone).setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible : l'état reste en mémoire pour cette visite */
  }
}

export function effacerStockage(cle, zone = 'local') {
  try {
    zoneDe(zone).removeItem(cle);
  } catch {
    /* rien à effacer */
  }
}
