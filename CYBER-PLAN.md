# Cyber Escape Challenge — plan à deux (branche `defi-cyber`)

> **État : les deux parties sont faites** (serveur et interface, page `/cyber`). Ce plan reste
> comme description du travail ; la partie B peut reprendre ou améliorer l'interface.

Défi AMAN Technologies : « Brèche dans l'archive ». Un pirate a scellé les archives du futur ;
le Voyageur ne se souvient plus de 2027 à 2046. Le joueur ouvre 4 coffres, un par un :
chaque bonne réponse ouvre un coffre, montre un souvenir, des œuvres et un « réflexe de défense »,
et donne accès au suivant. À la fin : rapport de mission (essais, indices, durée, rang).

| Coffre | Catégorie | Énigme | Débloque |
|---|---|---|---|
| 1 | Cryptographie | Message chiffré en Vigenère, clé dans la frise | Œuvres 2027-2036 + souvenir |
| 2 | Forensique | Mot caché dans le commentaire JPEG d'une photo | Œuvres 2037-2041 + souvenir |
| 3 | Ingénierie sociale | Faux courriel : trouver le domaine sosie | Œuvres 2042-2046 + souvenir |
| 4 | Réseau / Web | Journal d'accès : trouver l'IP qui énumère les identifiants (IDOR) | Hors du temps + message final |

Ce tableau décrit la version actuelle ; la répartition ci-dessous date du premier plan
(3 coffres). Le détail à jour est dans `INTEGRATION.md`.

## Qui fait quoi (aucun fichier en commun)

| Partie A — serveur et sécurité (Mohamed + Claude) | Partie B — interface (l'ami) |
|---|---|
| `server/cyber/coffre.js` (AES-256-GCM, PBKDF2, jetons HMAC) | `client/src/pages/CyberEscape.jsx` |
| `server/routes/cyber.js` (API `/api/cyber`) | `client/src/components/cyber/Coffre.jsx` (coffre SVG animé) |
| `scripts/sceller-archives.js` (chiffre les coffres, fabrique photo et journal) | `client/src/components/cyber/Niveau.jsx` (énoncé, indices, formulaire) |
| `server/data/cyber-mission.json` (textes publics), `cyber-archives.json` (chiffré) | `client/src/components/cyber/Dossier.jsx` (souvenir + `CarteOeuvre`) |
| `client/public/cyber/` (photo piégée, journal) | `client/src/stores/cyber.js` (progression en `localStorage`) |
| Tests `node --test server/cyber/` | `client/src/styles/cyber.css` (jetons de `tokens.css` seulement) |
| 1 ligne dans `server/index.js`, 1 dans `.gitignore` | 1 ligne dans `client/src/routes.jsx`, 1 dans `client/src/components/Entete.jsx` |
| `INTEGRATION.md` | |

Seul point de contact : **le contrat de l'API ci-dessous**. Si on doit le changer, on se prévient.

## Contrat de l'API

### `GET /api/cyber/mission`
```json
{
  "titre": "Brèche dans l'archive",
  "intro": "Je reviens de 2046…",
  "niveaux": [
    {
      "n": 1,
      "categorie": "Cryptographie",
      "titre": "Le message brouillé",
      "enonce": "…",
      "question": "Quel mot de passe le message déchiffré révèle-t-il ?",
      "indices": ["…", "…", "…"],
      "ressources": [
        { "lien": "/frise", "texte": "Ouvrir la frise du musée" },
        { "fichier": "/cyber/base-lunaire-2040.jpg", "texte": "Télécharger la photo", "alt": "…", "credit": "…" }
      ],
      "message": "RP PKVGEE C NGOUDP …"
    }
  ]
}
```
- `ressources` : `lien` = page interne du musée (utiliser `<Link>`), `fichier` = fichier à ouvrir ou
  télécharger (`<a href download>` ; si `alt` est présent c'est une image à afficher).
- `message` : seulement au niveau 1 (le texte chiffré à afficher en police à chasse fixe).

### `POST /api/cyber/niveaux/:n`
Corps : `{ "reponse": "texte", "jeton": "jeton du niveau n-1" }` (pas de jeton pour n = 1).

| Statut | Corps | Quand |
|---|---|---|
| 200 | `{ "reussi": true, "niveau": 1, "jeton": "…", "dossier": {…}, "fin": false }` | bonne réponse |
| 200 | `{ "reussi": false }` | mauvaise réponse : « Le coffre résiste. » |
| 400 | `{ "erreur": "…" }` | réponse vide ou trop longue (> 100 caractères), niveau inconnu |
| 403 | `{ "erreur": "…" }` | jeton absent, faux ou expiré : revenir au coffre précédent |
| 429 | `{ "erreur": "…" }` | plus de 10 essais par minute |

`dossier` :
```json
{
  "titre": "2027 – 2036 : la décennie qui répare",
  "souvenir": "Ça revient…",
  "oeuvres": ["id-oeuvre-1", "id-oeuvre-2"],
  "fin": "… (seulement au dernier niveau)"
}
```
Les `oeuvres` sont des identifiants : les retrouver avec `useMusee((s) => s.oeuvres)` et
`trouverOeuvre` (`stores/musee.js`), puis les afficher avec `<CarteOeuvre oeuvre={o} />`.
`fin: true` dans la réponse = mission terminée.

## Règles à respecter (partie B)
- Lire avant de coder : `CLAUDE.md`, `client/src/pages/Quiz.jsx` (modèle de page et de formulaire),
  `client/src/stores/memoire.js` (modèle de store + `utils/stockage.js`), `client/src/styles/tokens.css`.
- Textes en français ; classes existantes (`conteneur page etroit`, `bouton bouton-principal`,
  `champ`, `chapeau`, `surtitre`, `visuellement-cache`).
- Accessibilité WCAG 2.1 AA : `<label>` sur le champ, résultat annoncé dans un `role="status"`,
  focus visible, tout au clavier. Réussite/échec dit en toutes lettres, pas seulement en couleur.
- L'animation du coffre se coupe avec `mouvementReduitEffectif` et `contrasteEffectif`
  (`stores/reglages.js`) ; elle ne touche jamais le texte. Pas de librairie 3D.
- Couleurs, tailles, espacements : uniquement les variables de `tokens.css`.
- Le store garde seulement `{ jetons: {1: "…"}, dossiers: {1: {…}} }` dans `localStorage`
  (clé `musee2046.cyber`) ; **jamais la réponse tapée**. Bouton « Recommencer la mission ».
- Si l'API répond 403 : effacer la progression à partir de ce niveau et le dire au joueur.
- Le CSS est importé par la page (`import '../styles/cyber.css'`), pas par `main.jsx`.
- Brancher : dans `routes.jsx`,
  `{ path: 'cyber', lazy: differee(() => import('./pages/CyberEscape.jsx')) },`
  et dans `Entete.jsx`, ajouter `{ to: '/cyber', texte: 'Cyber Escape' }` à `LIENS_MENU`.

## Pour tester sans les vraies réponses
Les réponses ne sont pas dans le dépôt (`cyber-reponses.local.json` est ignoré par git).
Demander le fichier à Mohamed (en privé, jamais dans un commit), le poser à la racine, puis :
`node scripts/sceller-archives.js` et `npm run dev:server` + `npm run dev:client`.

## Règles communes
- Travailler sur `defi-cyber` ; `git pull` avant de commencer, petits commits.
- Ne pas modifier les fichiers de l'autre partie. Ne rien pousser sur `main`.
