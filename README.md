# Musée 2046

Musée virtuel et accessible des réussites de l'Humanité entre 2006 et 2046, réalisé pendant la
Nuit de l'Info 2026 (20ᵉ édition). Il compte **111 œuvres** : 98 de 2006 à 2046 (dont trois
rêves sans date) et 13 jalons d'avant 2006, l'époque des « origines ».

> Une IA nous a projetés en 2046. De retour en 2026, nous devons exposer ce que nous avons vu
> avant que nos souvenirs du futur ne s'effacent.

Parti pris : le futur est une **anticipation plausible** ; chaque invention de 2046 part d'une
technologie réelle de 2026, avec sa source. Les années futures sont fictives.

## Lancement en une commande

Prérequis : Node.js 20 ou plus.

```bash
npm install && npm run build && npm start
```

Le musée est alors sur <http://localhost:3000>.

Développement : `npm run dev:server` (API sur :3000) et `npm run dev:client` (Vite sur :5173,
avec proxy vers l'API). Tests de sécurité de l'espace admin : `npm test`.

## Fonctions

| ID | Fonction | État |
|----|----------|------|
| F1 | Accueil, visite libre (immersive) ou guidée | ✅ |
| F2 | Frise année par année (origines / réel / futur) | ✅ |
| F3 | 7 salles, présentées en grandes photos | ✅ |
| F4 | Fiche œuvre (origine 2026 + sources) | ✅ |
| F5 | Panneau d'accessibilité | ✅ |
| F6 | Visite guidée (10 œuvres, Suivant / Précédent) | ✅ |
| F7 | Souvenirs qui s'effacent + jauge | ✅ |
| F8 | Lecture audio (Web Speech) | ✅ |
| F9 | Mode « facile à lire » | ✅ |
| F10 | Recherche et filtres | ✅ |
| F11 | Quiz de sortie (5 questions) | ✅ |
| F12 | Vote du public (SQLite, 1 vote/min) | ✅ |
| F13 | Easter egg 20 ans (code Konami ↑↑↓↓←→←→BA, ou fin de jauge) | ✅ |
| F15 | Centres d'intérêt (page des salles, frise, visite guidée composée) | ✅ |
| F14 | Version anglaise | ⏳ non fait |

## Visite immersive

`/visite` ouvre une galerie plein écran, dessinée en CSS et SVG (aucune librairie 3D) :

- on avance d'œuvre en œuvre avec les flèches, la souris, le doigt ou le clavier ;
- interface minimale : bandeau fin (nom du musée, salle, « Salles », fermer), titre et année
  en bas, fiche complète dans un volet ;
- les commandes s'effacent après 3 s d'inactivité et reviennent au moindre geste ; elles
  restent affichées pour qui navigue au clavier, avec le focus à l'intérieur, en mouvement
  réduit ou avec le réglage « Garder les commandes visibles » ;
- sous-titres masqués par défaut (bouton « Sous-titres »), deux lignes au plus avec
  « Lire la suite » vers le volet ;
- clavier : `←` `→` pour avancer, `+` `−` pour zoomer, `F` pour la fiche, `Échap` pour refermer ;
- chaque salle a aussi une « version texte » classique (`/salles/:id`).

La visite guidée (`/visite-guidee`) réutilise la même galerie sur un parcours de 10 étapes,
composé selon les centres d'intérêt choisis.

**Le Voyageur**, personne revenue de 2046, raconte un souvenir par œuvre
(champ `narration` de chaque œuvre ; introduction et fin dans `server/data/narration.json`),
lu par la synthèse vocale du navigateur. Dans les grandes salles (jusqu'à 27 œuvres), la liste
« Aller à une œuvre » du panneau « Salles » (vignettes) évite de tout parcourir, et seules les œuvres
voisines de la caméra chargent leur image.

## L'accueil

Sous les salles, « Des origines à 2046 » résume la collection : une ligne en trois parties (les
origines en pointillé, un point par œuvre de 2006 à 2046, « hors du temps » qui s'efface) et les
six époques, chacune menant à ses œuvres dans la frise.

Au-dessus, **le Voyageur** raconte son premier chapitre : les quatre phrases de l'introduction
viennent une à une (« Suite », ou au fil de la voix, qui ne part que sur un clic ; la phrase lue
est surlignée), puis « Aidez-moi : entrer dans le musée ». Son **journal** se remplit avec la
visite : un souvenir par époque visitée (`narration` dans `epoques.json`), une ligne à 10, 25,
50 et 75 % des œuvres restaurées (`journal` dans `narration.json`, **à relire**), le mot de la
fin à 100 %.

## Le cadran du temps

Le cadran du temps règle l'époque du musée. Il se trouve **dans la visite immersive**, comme un
vieux poste de radio : replié, une ligne au-dessus du titre (année sur un petit afficheur,
époque, progression) ; au clic ou au focus clavier, un panneau sombre monte (sur téléphone, du
bas de l'écran) avec un trait par année, les époques, l'aiguille, « époque précédente /
suivante » et le titre de l'année. L'accueil y mène par « Voyager dans le temps ». Sur la
collection, les époques au-dessus de l'axe jouent le même rôle, et un index des années suit la
lecture. Les époques : Les origines (1796–2005, segment comprimé aux
seules années qui ont une œuvre),
L'ère du smartphone (2006–2015), Aujourd'hui (2016–2026, par défaut), La transition
(2027–2036), L'horizon (2037–2046) et Hors du temps (les rêves sans date).

- Chaque époque change la photo d'accueil et la couleur d'accent (couleurs par défaut) ; la
  mise en page ne bouge pas.
- Choisir une époque met en évidence sa plage sur la frise, emmène la visite à sa première
  œuvre et préremplit la recherche.
- Arrêté sur une année, le cadran en donne le titre (`server/data/annees.json`) et le nombre
  d'œuvres, avec le lien « Voir ses œuvres » vers la frise.
- Au clavier : `←` `→` avancent d'une année, `Page préc.` / `Page suiv.` d'une époque, `Échap`
  replie ; l'année est lue par les lecteurs d'écran.
- Le contraste élevé et les thèmes « Clair » ou « Sombre » l'emportent sur l'époque. Aucun son.
- **Voyage dans le temps** (0,8 s) : la photo avance vers le futur ou recule vers le passé et
  les années défilent. En mouvement réduit, l'échange est immédiat avec un fondu très court.
  Le texte n'est jamais flouté.
- Les millésimes de l'époque s'inscrivent au bas de la photo d'accueil, qui dérive très
  lentement.
- Pendant le chargement, un écran « machine à remonter le temps » (400 ms au minimum).
- Chacun de ces effets a son interrupteur et se coupe en mouvement réduit et en contraste élevé.
- Époques et couleurs sont décrites dans `server/data/epoques.json`.

### L'ambiance des époques

Chaque époque a son identité, posée par `client/src/styles/ambiance.css` :

| Époque | Photos | Signature |
|--------|--------|-----------|
| Les origines | tirage argentique, grain, rayures, vignettage | cadres dorés, papier d'archives, tenture, plaque de laiton au cadran |
| 2006–2015 | chaud, saturé, halo d'objectif | cadres aluminium, reflets, cadran bombé |
| Aujourd'hui | sans retouche (la référence) | un simple filet |
| 2027–2036 | vert d'eau, lumière douce | bois clair, rais de soleil |
| 2037–2046 | bleu froid, contraste fort, trame et reflet | panneaux lumineux, équerres, champ d'étoiles |
| Hors du temps | deux tons, nuit et lilas | œuvres sans bord, lévitation et lueur |

Chaque œuvre porte l'ambiance de **sa** époque (une salle les mélange) ; le fond, les murs et le
cadran suivent l'œuvre regardée, sinon le cadran. En arrivant dans une autre époque, une carte
l'annonce pendant deux secondes (un clic ou une touche la passe). Le réglage « Ambiance des
époques » coupe tout ; le contraste élevé aussi ; en mouvement réduit, rien ne bouge. Le sépia
des souvenirs effacés reste par-dessus. Les surfaces teintées ne s'appliquent qu'aux couleurs
par défaut. Captures : [`docs/epoques/`](docs/epoques/).

### Importer le contenu préparé

```bash
npm run contenu
```

Le script (`scripts/importer-contenu.js`) lit `contenu/` sans jamais l'écrire. Il construit
`server/data/oeuvres.json` et `annees.json`, fusionne `epoques.json`, copie les photos dans
`client/public/images/` et recopie leurs crédits. **Pour les œuvres venues de `contenu/`, c'est
`contenu/` qui fait foi.** On peut le relancer à volonté : une photo remplacée à la main est
conservée (`npm run contenu -- --forcer` pour l'écraser). Une copie de plus de 400 Ko est
recompressée (sous Windows ; ailleurs elle est copiée telle quelle et signalée). La base ne relit
pas ces fichiers d'elle-même : `npm run contenu -- --reinitialiser` (voir « Espace admin »).
Une photo mal cadrée se corrige avec `image.cadrage` dans `oeuvres.json` (valeur CSS
`object-position`, par exemple `"50% 0%"`).

`contenu/` n'est pas versionné : le site se construit à partir de `server/data/` et
`client/public/images/`.

### Photos de fond et décors de salle

Facultatifs : sans eux, le musée garde la couleur de l'époque ou de la salle.

| Dossier | Nom du fichier | Où elle apparaît |
|---------|----------------|------------------|
| `client/public/images/epoques/` | `<id de l'époque>.jpg` | grande photo de l'accueil |
| `client/public/images/salles/` | `<id de la salle>.jpg` | en-tête de la salle, entrée dans la visite |

**Remplacer une photo : déposer un fichier du même nom et recharger la page.** Le crédit se
renseigne dans le champ `image` (`credit`, `licence`, `source`) de `epoques.json` ou
`salles.json`, puis `npm run contenu -- --reinitialiser` (ou depuis l'espace admin) ; il s'affiche sur la page « À propos » et derrière
le bouton « Crédit photo ». Les titres sont placés hors des photos. Le thème « Contraste » retire
les photos de fond (l'accueil) et garde les photos de contenu (salles, œuvres), sans retouche,
cernées de blanc.

## Direction artistique

Inspirée du Centre Pompidou : fond blanc, encre presque noire, un seul accent (bleu, ou la
couleur de l'époque), angles droits, un seul bouton plein par écran. Les photos portent la
couleur. Police Archivo, libre (l'UniversNext du Centre Pompidou est sous licence), serif réservé aux
citations du Voyageur.

## Choix techniques

- **Interface** : React + Vite, React Router (une URL par salle et par œuvre),
  Zustand (œuvres visitées, réglages et époque, sauvegardés dans `localStorage`).
- **Serveur** : Node.js + Express, helmet (en-têtes de sécurité), compression,
  express-rate-limit (un vote par visiteur et par minute).
- **Données** : SQLite via `better-sqlite3` (`server/data/musee.db`). Elle est remplie depuis
  `server/data/*.json` au premier démarrage, puis fait référence : contenu, votes et compte
  admin y sont conservés.
- **Photos** : facultatives, libres de droits et créditées, dans
  `client/public/images/oeuvres/` (mode d'emploi dans ce dossier). Remplacer un fichier suffit,
  sans recompiler. Si une photo manque, une tuile unie avec l'année (ou le numéro de la salle) la
  remplace.
- **Éco-conception** : trois polices servies par le site (aucun service tiers), photos chargées
  seulement à l'approche de l'écran, pages chargées à la demande, pas de vidéo.
- **Vie privée** : pour les visiteurs, aucun compte, aucun cookie, aucune donnée personnelle,
  aucune saisie libre enregistrée. Seul le compte admin (la personne propriétaire) utilise un
  cookie de session.

## Espace admin

Un seul compte, celui de la personne propriétaire : il modifie les œuvres, les salles et les
photos. Pas d'inscription, pas de mot de passe par défaut, pas de connexion par un tiers.

```bash
npm run admin:creer          # crée le compte (mot de passe tapé sans s'afficher, 12 caractères au moins)
npm run admin:mot-de-passe   # le change et ferme les sessions ouvertes
```

La page est `/admin` ; aucun lien du site n'y mène et elle est marquée `noindex`. On y trouve :

- un tableau de bord : chiffres cliquables, liste « À faire », dernières modifications, répartition
  par salle et par époque, journal complet sur sa page ;
- la liste des œuvres : vues en onglets, filtres et page gardés dans l'adresse, sélection multiple
  (changer de salle, exporter en JSON) ;
- une fiche en deux colonnes : le texte et la photo s'enregistrent d'un seul envoi, les sources se
  réordonnent, la suppression demande de recopier le titre ;
- les salles, les époques et « Mon compte » (identifiant et mot de passe).

Au clavier : Ctrl+K cherche une page ou une fiche, Ctrl+S enregistre, « ? » liste les raccourcis
(désactivable). Quitter une fiche modifiée demande confirmation. Le tableau de bord compte les votes
par jour (un total, rien sur les visiteurs).

| Commande | Effet |
|----------|-------|
| `npm run exporter` | recopie la base dans `server/data/*.json` (pour garder les modifications dans git) |
| `npm run contenu -- --reinitialiser` | la base reprend les fichiers JSON, après confirmation : les modifications non exportées sont perdues |

- **Sauvegarde** : `server/data/musee.db` contient le contenu ; les photos envoyées sont dans
  `client/public/images/`. Sauvegarder les deux. Sur Render (offre gratuite), tout est effacé à
  chaque déploiement : l'espace admin est fait pour un serveur dont le disque est conservé.
- **Sécurité** : mot de passe haché avec scrypt ; session de 8 heures dans un cookie
  `HttpOnly`, `SameSite=Strict` (et `Secure` en HTTPS) ; cinq essais ratés par quart d'heure
  (par adresse et par identifiant) ; origine vérifiée sur chaque modification ; contrôle de
  tous les champs côté serveur ; photos JPEG, PNG ou WebP de 3 Mo au plus, reconnues à leur
  contenu ; chaque action est inscrite au journal.
- **Variables facultatives** : `TRUST_PROXY` (nombre de proxys devant l'application, 1 par
  défaut ; 0 si elle est exposée directement) ; `SITE_ORIGINE` (par exemple
  `https://musee.exemple.fr`, si un proxy ne transmet pas le nom d'hôte).

## Accessibilité

Thème clair par défaut (même sur un appareil en mode sombre), thèmes sombre et contraste élevé
au choix, texte jusqu'à 175 %, police lisible, interligne,
réduction des animations (aussi suivie depuis le système), mode « facile à lire », lecture
audio, navigation au clavier. Les effets (souvenirs en sépia, parallaxe, voyage dans le temps,
fond en mouvement, années géantes, écran de démarrage) ont chacun leur interrupteur, se coupent
en mouvement réduit et en contraste élevé, et ne touchent jamais le texte.

Vérifié à la main à 375 × 812, 800 × 600, 1280 × 800 et 1366 × 768. Les audits Lighthouse, WAVE et NVDA restent
à faire.

## API

- `GET /api/oeuvres` (filtre `?salle=`) · `GET /api/oeuvres/:id`
- `GET /api/salles` · `GET /api/recit` · `GET /api/epoques` · `GET /api/annees`
- `GET /api/votes` · `POST /api/votes` (`{ "oeuvreId": "..." }`)
- `/api/admin/*` : réservé au compte admin (connexion, contenu, œuvres, salles, photos, journal)

## Hébergement (Render)

Service web Node décrit par `render.yaml` : build `npm install --include=dev && npm run build`
(Vite est une dépendance de développement), démarrage `npm start`. Sur l'offre gratuite, le
disque est effacé à chaque déploiement : le contenu repart des fichiers JSON, les votes de
zéro, et les modifications faites dans l'espace admin sont perdues.

## Licence

MIT, voir [LICENSE](LICENSE). Sources des œuvres : page « À propos » du site.
