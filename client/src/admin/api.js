// Les appels à /api/admin. La session est un cookie que le navigateur envoie de lui-même ;
// rien n'est gardé dans le stockage local.
export class ErreurAdmin extends Error {
  constructor(message, statut, champs = {}) {
    super(message);
    this.statut = statut;
    this.champs = champs;
  }
}

export async function appeler(chemin, methode = 'GET', corps = {}) {
  let reponse;
  try {
    reponse = await fetch(`/api/admin${chemin}`, methode === 'GET'
      ? undefined
      : { method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  } catch {
    throw new ErreurAdmin('Le serveur ne répond pas. Réessayez.', 0);
  }
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) {
    throw new ErreurAdmin(donnees.erreur ?? `Le serveur a refusé la demande (${reponse.status}).`, reponse.status, donnees.champs ?? {});
  }
  return donnees;
}

// Le contenu d'un fichier choisi, en base 64.
export const lireFichier = (fichier) => new Promise((ok, ko) => {
  const lecteur = new FileReader();
  lecteur.onload = () => ok(String(lecteur.result).split(',')[1] ?? '');
  lecteur.onerror = () => ko(new ErreurAdmin('Fichier illisible.', 0, { fichier: 'Fichier illisible.' }));
  lecteur.readAsDataURL(fichier);
});
