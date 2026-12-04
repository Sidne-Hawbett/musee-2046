// Le compte admin, depuis la ligne de commande (il n'y a pas d'inscription sur le site) :
//   npm run admin:creer          crée l'unique compte
//   npm run admin:mot-de-passe   change son mot de passe et ferme les sessions
// Le mot de passe se tape sans s'afficher ; il n'est ni enregistré en clair ni journalisé.
import { createInterface } from 'node:readline';
import {
  changerMotDePasse, creerAdmin, nombreAdmins, refusMotDePasse, trouverAdmin, LONGUEUR_MIN,
} from '../server/admin/comptes.js';

// Réponses lues ligne à ligne quand l'entrée n'est pas un clavier (script de déploiement).
const lignes = process.stdin.isTTY ? null : createInterface({ input: process.stdin })[Symbol.asyncIterator]();

async function demander(question, cache = false) {
  process.stdout.write(question);
  if (lignes) {
    const { value } = await lignes.next();
    process.stdout.write('\n');
    return value ?? '';
  }
  const lecture = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (cache) lecture._writeToOutput = () => {}; // rien ne s'affiche pendant la frappe
  return new Promise((ok) => {
    lecture.on('SIGINT', () => process.exit(130));
    lecture.question('', (reponse) => {
      lecture.close();
      if (cache) process.stdout.write('\n');
      ok(reponse);
    });
  });
}

async function nouveauMotDePasse() {
  const motDePasse = await demander(`Mot de passe (${LONGUEUR_MIN} caractères au moins, saisie masquée) : `, true);
  const refus = refusMotDePasse(motDePasse);
  if (refus) throw new Error(refus);
  if (await demander('Le même, pour confirmer : ', true) !== motDePasse) throw new Error('Les deux saisies diffèrent.');
  return motDePasse;
}

try {
  const action = process.argv[2];
  if (action === 'creer') {
    if (nombreAdmins()) throw new Error('Un compte admin existe déjà : « npm run admin:mot-de-passe » change son mot de passe.');
    const identifiant = await demander('Identifiant : ');
    const nom = await creerAdmin(identifiant, await nouveauMotDePasse());
    console.log(`Compte admin « ${nom} » créé. Connexion sur la page /admin du musée.`);
  } else if (action === 'mot-de-passe') {
    if (!nombreAdmins()) throw new Error('Aucun compte admin : lancez « npm run admin:creer ».');
    const identifiant = await demander('Identifiant : ');
    if (!trouverAdmin(identifiant)) throw new Error('Aucun compte admin à ce nom.');
    await changerMotDePasse(identifiant, await nouveauMotDePasse());
    console.log('Mot de passe changé. Les sessions ouvertes sont fermées.');
  } else throw new Error('Usage : node scripts/admin.js creer | mot-de-passe');
  process.exit(0);
} catch (erreur) {
  console.error(erreur.message);
  process.exit(1);
}
