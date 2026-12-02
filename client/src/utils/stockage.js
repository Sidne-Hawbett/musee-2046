// Accès sûr au localStorage : il peut être bloqué (navigation privée, réglages).
export function lireStockage(cle, defaut) {
  try {
    const brut = localStorage.getItem(cle);
    return brut ? JSON.parse(brut) : defaut;
  } catch {
    return defaut;
  }
}

export function ecrireStockage(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible : l'état reste en mémoire pour cette visite */
  }
}
