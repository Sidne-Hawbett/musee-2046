# Musée 2046

Musée virtuel et accessible des réussites de l'Humanité entre 2006 et 2046, réalisé pendant la
Nuit de l'Info 2026 (20ᵉ édition).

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
avec proxy vers l'API).

## Fonctions

| ID | Fonction | État |
|----|----------|------|
| F1 | Accueil, visite libre (immersive) ou guidée | ✅ |
| F2 | Frise 2006–2046 (réel / futur) | ✅ |
| F3 | 7 salles et plan du musée | ✅ |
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
| F15 | Centres d'intérêt (accueil, plan, frise, visite guidée composée) | ✅ |
| F14 | Version anglaise | ⏳ non fait |

## Visite immersive

`/visite` ouvre une galerie plein écran, dessinée en CSS et SVG (aucune librairie 3D) :

- on avance d'œuvre en œuvre avec les boutons ronds, la souris, le doigt ou le clavier ;
- menu des salles repliable (ouvert d'office seulement à partir de 1100 × 900 px), titre et
  zoom en bas, plein écran, lecture audio, fiche complète dans un volet ;
- sous-titres sur deux lignes au plus, avec « Lire la suite » vers le volet ;
- le cadran du temps y est réduit à l'année et à l'époque ; il se déplie au clic ou au focus
  clavier ;
- clavier : `←` `→` pour avancer, `+` `−` pour zoomer, `F` pour la fiche, `Échap` pour refermer ;
- chaque salle a aussi une « version texte » classique (`/salles/:id`).

La visite guidée (`/visite-guidee`) réutilise la même galerie sur un parcours de 10 étapes,
composé selon les centres d'intérêt choisis.

**Le Voyageur**, personne revenue de 2046, raconte un souvenir par œuvre
(`server/data/narration.json`), lu par la synthèse vocale du navigateur.

## Le cadran du temps

Une bande de radio, en bas de chaque page et dans la galerie, règle l'époque du musée :
L'ère du smartphone (2006–2015), Aujourd'hui (2016–2026, par défaut), La transition
(2027–2036), L'horizon (2037–2046) et Hors du temps (les rêves sans date).

- Chaque époque change couleurs, texture et accents ; la mise en page ne bouge pas.
- Choisir une époque met en évidence sa plage sur la frise, emmène la visite à sa première
  œuvre et préremplit la recherche.
- Au clavier : `←` `→` avancent d'une année, `Page préc.` / `Page suiv.` d'une époque ; les
  époques sont aussi des boutons, et le changement est annoncé aux lecteurs d'écran.
- Le contraste élevé et les thèmes « Clair » ou « Sombre » l'emportent sur l'époque. Aucun son.
- **Voyage dans le temps** (0,8 s) : le fond fonce vers le futur ou recule vers le passé, avec
  des stries et la neige de radio, et les années défilent sur le cadran. En mouvement réduit,
  l'échange est immédiat avec un fondu très court. Le texte n'est jamais flouté.
- Les millésimes de l'époque sont peints en filigrane derrière les pages et au fond de la
  galerie ; la photo de fond dérive très lentement.
- Pendant le chargement, un écran « machine à remonter le temps » (400 ms au minimum).
- Chacun de ces effets a son interrupteur et se coupe en mouvement réduit et en contraste élevé.
- Époques et couleurs sont décrites dans `server/data/epoques.json`.

### Importer les photos préparées

```bash
npm run photos
```

Le script (`scripts/importer-photos.js`) lit `contenu/` sans jamais l'écrire, copie les photos
dans `client/public/images/` et recopie les crédits dans `server/data/*.json`. On peut le
relancer à volonté : une photo remplacée à la main est conservée (`npm run photos -- --forcer`
pour l'écraser). Seules les œuvres déjà au musée reçoivent une photo. Relancer ensuite le
serveur. Une photo mal cadrée se corrige avec `image.cadrage` (valeur CSS `object-position`,
par exemple `"50% 0%"`).

### Photos de fond et décors de salle

Facultatifs : sans eux, le musée garde la couleur de l'époque ou de la salle.

| Dossier | Nom du fichier | Où elle apparaît |
|---------|----------------|------------------|
| `client/public/images/epoques/` | `<id de l'époque>.jpg` | fond des pages |
| `client/public/images/salles/` | `<id de la salle>.jpg` | en-tête de la salle, entrée dans la visite |

**Remplacer une photo : déposer un fichier du même nom et recharger la page.** Le crédit se
renseigne dans le champ `image` (`credit`, `licence`, `source`) de `epoques.json` ou
`salles.json`, puis on relance le serveur ; il s'affiche sur la page « À propos » et derrière
le bouton « ⓘ Photo ». Un voile garde le texte à 4,5:1 au moins, et le thème « Contraste »
retire les photos.

## Choix techniques

- **Interface** : React + Vite, React Router (une URL par salle et par œuvre),
  Zustand (œuvres visitées, réglages et époque, sauvegardés dans `localStorage`).
- **Serveur** : Node.js + Express, helmet (en-têtes de sécurité), compression,
  express-rate-limit (un vote par visiteur et par minute).
- **Données** : SQLite via `better-sqlite3` (`server/data/musee.db`, créée au démarrage).
  Les salles et les œuvres y sont rechargées à chaque démarrage depuis
  `server/data/*.json`, modifiables sans toucher au code ; les votes sont conservés.
- **Photos** : facultatives, libres de droits et créditées, dans
  `client/public/images/oeuvres/` (mode d'emploi dans ce dossier). Remplacer un fichier suffit,
  sans recompiler. Une œuvre sans photo reçoit une composition SVG calculée dans le navigateur.
- **Éco-conception** : trois polices servies par le site (aucun service tiers), photos chargées
  seulement à l'approche de l'écran, pages chargées à la demande, pas de vidéo.
- **Vie privée** : aucun compte, aucun cookie, aucune donnée personnelle, aucune saisie libre
  enregistrée.

## Accessibilité

Thèmes clair, sombre et contraste élevé, texte jusqu'à 175 %, police lisible, interligne,
réduction des animations (aussi suivie depuis le système), mode « facile à lire », lecture
audio, navigation au clavier. Les effets (souvenirs en sépia, parallaxe, voyage dans le temps,
fond en mouvement, années géantes, écran de démarrage) ont chacun leur interrupteur, se coupent
en mouvement réduit et en contraste élevé, et ne touchent jamais le texte.

Vérifié à la main à 375, 768 et 1280 px de large. Les audits Lighthouse, WAVE et NVDA restent
à faire.

## API

- `GET /api/oeuvres` (filtre `?salle=`) · `GET /api/oeuvres/:id`
- `GET /api/salles` · `GET /api/recit` · `GET /api/epoques`
- `GET /api/votes` · `POST /api/votes` (`{ "oeuvreId": "..." }`)

## Hébergement (Render)

Service web Node décrit par `render.yaml` : build `npm install --include=dev && npm run build`
(Vite est une dépendance de développement), démarrage `npm start`. Sur l'offre gratuite, le
disque est effacé à chaque déploiement : les votes repartent de zéro.

## Licence

MIT, voir [LICENSE](LICENSE). Sources des œuvres : page « À propos » du site.
