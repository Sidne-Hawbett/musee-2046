# Intégration du Cyber Escape Challenge dans `main`

Tout le défi vit dans des fichiers nouveaux. Voici les **seules** lignes modifiées dans les
fichiers de l'équipe :

| Fichier | Modification |
|---|---|
| `server/index.js` | `import cyber from './routes/cyber.js';` et `app.use('/api/cyber', cyber);` (avant le 404 de `/api`) |
| `.gitignore` | `cyber-reponses.local.json` |
| `client/src/routes.jsx` | `{ path: 'cyber', lazy: differee(() => import('./pages/CyberEscape.jsx')) },` *(partie B)* |
| `client/src/components/Entete.jsx` | `{ to: '/cyber', texte: 'Cyber Escape' }` dans `LIENS_MENU` *(partie B)* |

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
- Tests : `node --test server/cyber/` (15 tests : crypto, jeton falsifié, niveau sauté, 400, 429).

## Choix de sécurité (pour le jury)
- **Aucune réponse dans le code ni dans le dépôt**, pas même un hash : la réponse normalisée est
  la clé (PBKDF2), et une mauvaise clé fait échouer l'authentification GCM.
- **Pas de saut de niveau** : le niveau *n* exige un jeton signé par le serveur pour le niveau *n − 1*.
- **Entrées strictes** : objet JSON avec `reponse` (1 à 100 caractères) et `jeton` seulement, ≤ 1 ko.
- **10 essais/min/IP**, compteur en mémoire. La réponse n'est jamais stockée ni journalisée
  (y compris un JSON mal formé : géré par `erreursCyber` avant le gestionnaire général).
- **Aucune vraie faille** : la « fuite » des métadonnées et le journal d'accès sont des fichiers
  statiques simulés ; les IP viennent des plages de documentation (RFC 5737).
- **Limite assumée** : `cyber-archives.json` est public, donc une réponse peut être devinée hors
  ligne par force brute ; PBKDF2 la ralentit (600 000 itérations par essai) sans l'empêcher.
  Pour un jeu d'énigmes, c'est le compromis choisi : le serveur n'a aucun secret à protéger
  hormis la clé des jetons.

## Modifier les énigmes
1. Éditer `cyber-reponses.local.json` (réponses, souvenirs) et `server/data/cyber-mission.json` (énoncés).
2. `node scripts/sceller-archives.js`
3. `node --test server/cyber/`, puis commiter les fichiers régénérés (jamais le `.local.json`).
