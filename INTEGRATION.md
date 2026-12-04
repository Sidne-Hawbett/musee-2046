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
  coffres et fabrique le journal d'accès (`client/public/cyber/journal-acces.txt`).
- Interface : `client/src/pages/CyberEscape.jsx`, `client/src/components/cyber/` (Coffre, Eventail,
  Niveau, Voyageur, Decision, Courriels, Outils, Dossier, Rapport, `sons.js`), `client/src/stores/cyber.js`, `client/src/styles/cyber.css`.
- Tests : `node --test server/cyber/` (20 tests : crypto, jeton falsifié, niveau sauté, jeton d'une
  autre version, archives invalides, verrou progressif, 400, 403, 429, 503).

## Le jeu : une enquête en 3 coffres
Le sujet demande « deux ou trois énigmes » : la mission en compte trois, une par grand domaine de la
cybersécurité. Un pirate a scellé les souvenirs du Voyageur (2006 → 2046). Chaque coffre ouvert rend
une période du musée et un **fragment** de la signature du pirate ; remis dans l'ordre des coffres
(CHRO, NOPHA, GE), ils donnent son nom, affiché dans le rapport final.

| Coffre | Domaine | Énigme | Outil intégré | Œuvres rendues |
|---|---|---|---|---|
| 1 | Cryptographie | Message Vigenère, clé dans la frise du musée | Déchiffreur de Vigenère | 2006–2026 |
| 2 | Ingénierie sociale | Repérer le faux courriel et son domaine sosie (rn au lieu de m) | Vraie destination des liens | 2027–2041 |
| 3 | Réseau et Web | Trouver l'IP qui énumère les billets (IDOR) dans un journal d'accès | Filtre et comptage du journal | 2042–2046 et hors du temps |

Après chaque coffre : le souvenir du Voyageur, les œuvres de la période, le fragment, une fiche
« réflexe de défense » et une **décision de sécurité** (question à choix, avec explication).
Le Voyageur guide le joueur : il réagit à l'arrivée, aux erreurs, aux indices, à la réussite et
aux décisions (texte écrit à la main, à relire ; lecture à voix haute possible).
À la fin : rapport de mission (essais, indices, bonnes décisions, durée) et rang (Sentinelle,
Analyste, Recrue prometteuse) : chaque essai raté, indice ou mauvaise décision coûte un point
(Sentinelle jusqu'à 1 point, Analyste jusqu'à 4).

Les fragments et les décisions sont **dans les dossiers chiffrés** : rien n'est visible dans le
site avant l'ouverture du coffre.

## Design de la page
Même habillage que le site principal : `/cyber` fait partie des pages « sombres » (classe
`.page-sombre` posée par `App.jsx` et `main.jsx` : fond noir, texte ivoire, barre de navigation en
capsule). `.cyber` dans `cyber.css` reprend ces valeurs et ajoute l'or de la galerie des salles
(`#c9a67d`) pour les repères. Les motifs viennent des pages « Les salles » et « La frise » :
- **Une** : photo du coffre choisi en plein cadre sous un voile (noir et blanc tant qu'il est
  scellé), pastille « Défi AMAN Technologies » au-dessus d'un titre serif, comme la frise.
- **Éventail des coffres** (`Eventail.jsx`), comme celui des salles : la carte du coffre au centre,
  photo plein cadre et texte posé dessus (état en pastille, énoncé, lien « Ouvrir le coffre → »),
  ses voisins en retrait de chaque côté (éventail circulaire), la capsule de verre dessous
  (‹ numéro, titre, avancement ›) et les points d'avancement. À gauche, la barre verticale de
  raccourcis (énigme, archives, sons).
- **Panneaux en verre dépoli** (flou, bord blanc translucide, coins de 24 px, boutons en pilule)
  posés sur la photo du coffre en cours, très assombrie.
- **Énigme et archives**, avec les motifs des autres pages : bouton principal en pilule dorée
  (« Visiter la salle » de la visite guidée), boutons secondaires en pilules de verre, champs
  soulignés d'un filet (page « Rechercher »), surtitres dorés espacés, « Archives restaurées » en
  capitales serif avec un court filet, note du Voyageur au cadre doré, et les œuvres de chaque
  dossier en rail horizontal avec flèches (« Toutes les œuvres de la salle »).
- **Coffre en cours** : l'énigme dans un grand panneau ; à côté, la « pièce exposée » (le coffre et
  sa fiche : domaine, état, essais, indices) et la « note du Voyageur », qui réagit au joueur.
- **Sons** discrets synthétisés dans le navigateur, **coupés par défaut** (bouton « Sons »).
- **Contraste élevé** : noir, blanc et jaune du musée, sans photo de fond, ni verre dépoli, ni filtre.
- **Mouvement réduit** : aucune animation ni transition. Aucun effet ne touche le texte.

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
- **Progression par visiteur et par session** : le serveur ne garde aucun état d'ouverture ;
  jetons, dossiers et statistiques vivent dans le `sessionStorage` de l'onglet (clé
  `musee2046.cyber`). Ils survivent à un rechargement mais disparaissent à la fermeture de
  l'onglet : un autre visiteur, même sur le même ordinateur, trouve les 3 coffres fermés. Seule la
  préférence « sons » reste en `localStorage` (`musee2046.cyber.sons`). L'ancienne progression
  partagée en `localStorage` est effacée au premier chargement.
- **Outils côté client** : l'inspecteur de fichier et l'analyseur de journal tournent dans le
  navigateur ; aucun fichier du joueur n'est envoyé. Les liens du faux courriel ne sont jamais
  cliquables, et ses domaines sont réservés (`.example`, RFC 2606).
- **Verrou progressif** : après 5 échecs sur un même coffre, l'IP attend 30 s, puis 1 min,
  2 min… (5 min au plus) avant de réessayer ce coffre (429 + Retry-After) ; une réussite remet
  le compteur à zéro. Seuls l'adresse et un compteur sont gardés, en mémoire.
- **10 essais/min/IP**, compteur en mémoire. La réponse n'est jamais stockée ni journalisée
  (y compris un JSON mal formé : géré par `erreursCyber` avant le gestionnaire général).
- **Aucune vraie faille** : le faux courriel et le journal d'accès sont des fichiers
  statiques simulés ; les IP viennent des plages de documentation (RFC 5737).
- **Limite assumée** : `cyber-archives.json` est public, donc une réponse peut être devinée hors
  ligne par force brute ; PBKDF2 la ralentit (600 000 itérations par essai) sans l'empêcher.
  Pour un jeu d'énigmes, c'est le compromis choisi : le serveur n'a aucun secret à protéger
  hormis la clé des jetons.

## Modifier les énigmes
1. Éditer `cyber-reponses.local.json` (réponses, souvenirs) et `server/data/cyber-mission.json` (énoncés).
2. `node scripts/sceller-archives.js`
3. `node --test server/cyber/`, puis commiter les fichiers régénérés (jamais le `.local.json`).
