# Intégration du Cyber Escape Challenge dans `main`

Tout le défi vit dans des fichiers nouveaux. Voici les **seules** lignes modifiées dans les
fichiers de l'équipe :

| Fichier | Modification |
|---|---|
| `server/index.js` | `import cyber from './routes/cyber.js';` et `app.use('/api/cyber', cyber);` (avant le 404 de `/api`) |
| `.gitignore` | `cyber-reponses.local.json` |
| `client/src/routes.jsx` | `{ path: 'cyber', lazy: differee(() => import('./pages/CyberEscape.jsx')) },` |
| `client/src/components/Entete.jsx` | `{ to: '/cyber', texte: 'Cyber Escape' }` dans `LIENS_MENU` |

Aucune dépendance ajoutée (`express-rate-limit` est déjà là). `package.json` n'est pas modifié.

## Variable d'environnement (recommandée sur Render)
`CYBER_SECRET` : secret des jetons de progression. Sans elle, un secret aléatoire est tiré à
chaque démarrage et les joueurs recommencent la mission après un redémarrage du serveur.
Sur Render : Environment → ajouter `CYBER_SECRET` (valeur longue et aléatoire).

## Fichiers du défi
- `server/cyber/coffre.js` : normalisation, PBKDF2-SHA256 (600 000 itérations), AES-256-GCM,
  jetons HMAC-SHA256 comparés avec `timingSafeEqual`, chiffre de Vigenère.
- `server/routes/cyber.js` : `GET /api/cyber/mission`, `POST /api/cyber/niveaux/:n`.
- `server/data/cyber-mission.json` : textes publics des énigmes (à relire).
- `server/data/cyber-archives.json` : coffres chiffrés, produits par le script.
- `scripts/sceller-archives.js` : lit `cyber-reponses.local.json` (non versionné), chiffre les
  coffres et fabrique `client/public/cyber/` (photo au commentaire JPEG, journal d'accès).
- Interface : `client/src/pages/CyberEscape.jsx`, `client/src/components/cyber/` (Coffre, Galerie,
  Niveau, Courriels, Outils, Dossier, Rapport), `client/src/stores/cyber.js`, `client/src/styles/cyber.css`.
- Tests : `node --test server/cyber/` (19 tests : crypto, jeton falsifié, niveau sauté, jeton d'une
  autre version, archives invalides, 400, 403, 429, 503).

## Le jeu : 4 coffres, 4 domaines de la cybersécurité
| Coffre | Domaine | Énigme | Outil intégré |
|---|---|---|---|
| 1 | Cryptographie | Message Vigenère, clé dans la frise du musée | Déchiffreur de Vigenère |
| 2 | Forensique | Mot caché (Base64) dans le commentaire JPEG d'une photo d'œuvre | Inspecteur JPEG + décodeur Base64 |
| 3 | Ingénierie sociale | Repérer le faux courriel et son domaine sosie (rn au lieu de m) | Vraie destination des liens |
| 4 | Réseau et Web | Trouver l'IP qui énumère les billets (IDOR) dans un journal d'accès | Filtre et comptage du journal |

Chaque coffre rouvert donne un souvenir du Voyageur, les œuvres de la période et une fiche
« réflexe de défense ». À la fin : rapport de mission (essais, indices, durée, rang).


## Design de la page
La page `/cyber` est une « salle des coffres » de nuit, traitée comme une salle de musée :
**exception assumée au thème clair**, limitée à cette page (`.cyber` dans `cyber.css`). Les jetons
du musée y sont redéfinis avec des valeurs sombres (mêmes rôles) : ivoire pour le texte et le
bouton principal, or (`--cyber-or`) réservé aux surtitres et numéros.
- **Une** : titre en capitales serif, citation du Voyageur, lien « Commencer l'enquête »,
  progression « 01 / 04 », et la photo du coffre en cours.
- **Galerie** : les 4 coffres accrochés avec leur cartel. Scellé, la photo est en noir et blanc
  et voilée, avec un cadenas ; ouvert, elle retrouve ses couleurs. L'état est toujours écrit.
- **Scène** : la photo du coffre en cours, très assombrie, sert de décor ; l'énigme tient dans un
  seul panneau, découpé par des filets fins.
- Photos déjà présentes dans le musée et créditées (`visuel` dans `cyber-mission.json`, crédits
  en bas de page).
- **Contraste élevé** : aucune redéfinition (noir, blanc, jaune du musée), ni transparence, ni
  filtre sur les photos.
- **Mouvement réduit** : aucune animation ni transition.
- Textes au moins 6:1 sur le panneau ; les filtres sont sur des images ou des pseudo-éléments,
  jamais sur le texte.

## Choix de sécurité (pour le jury)
- **Aucune réponse dans le code ni dans le dépôt**, pas même un hash : la réponse normalisée est
  la clé (PBKDF2), et une mauvaise clé fait échouer l'authentification GCM.
- **Pas de saut de niveau** : le niveau *n* exige un jeton signé par le serveur pour le niveau *n − 1*.
- **Jetons liés à la version des archives** : un rescellement invalide tous les anciens jetons ;
  expiration au bout de 7 jours.
- **Entrées strictes** : objet JSON avec `reponse` (1 à 100 caractères, sans caractère de
  contrôle) et `jeton` seulement, ≤ 1 ko ; tout champ inattendu est refusé.
- **Anti-déni de service** : au plus 4 dérivations PBKDF2 simultanées (sinon 503 + Retry-After),
  car chaque essai coûte du calcul au serveur.
- **Démarrage sûr** : des archives incomplètes ou mal numérotées désactivent le jeu (503) au lieu
  de servir un état incohérent.
- **Outils côté client** : l'inspecteur de fichier et l'analyseur de journal tournent dans le
  navigateur ; aucun fichier du joueur n'est envoyé. Les liens du faux courriel ne sont jamais
  cliquables, et ses domaines sont réservés (`.example`, RFC 2606).
- **10 essais/min/IP**, compteur en mémoire. La réponse n'est jamais stockée ni journalisée
  (y compris un JSON mal formé : géré par `erreursCyber` avant le gestionnaire général).
- **Aucune vraie faille** : la « fuite » des métadonnées et le journal d'accès sont des fichiers
  statiques simulés (photo, courriels, journal) ; les IP viennent des plages de documentation (RFC 5737).
- **Limite assumée** : `cyber-archives.json` est public, donc une réponse peut être devinée hors
  ligne par force brute ; PBKDF2 la ralentit (600 000 itérations par essai) sans l'empêcher.
  Pour un jeu d'énigmes, c'est le compromis choisi : le serveur n'a aucun secret à protéger
  hormis la clé des jetons.

## Modifier les énigmes
1. Éditer `cyber-reponses.local.json` (réponses, souvenirs) et `server/data/cyber-mission.json` (énoncés).
2. `node scripts/sceller-archives.js`
3. `node --test server/cyber/`, puis commiter les fichiers régénérés (jamais le `.local.json`).
