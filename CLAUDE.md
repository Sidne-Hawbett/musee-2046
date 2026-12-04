# Musée 2046 — contexte du projet

Musée virtuel accessible des réussites de l'Humanité (2006–2046), pour la Nuit de l'Info 2026
(3 déc. 16h39 → 4 déc. 8h01). Projet mené seul par Mohamed Mahmoud Hawbett. Spécification :
« Cahier des charges – Musée 2046 (Nuit de l'Info 2026).pdf » (sur le Bureau, mis à jour pendant
la session : ajout de F15, comptes/Google exclus).

## Stack et lancement

- React + Vite + React Router (v7, mode librairie) + Zustand côté `client/` ; Node 20 + Express + SQLite
  côté `server/`.
- Une commande : `npm install && npm run build && npm start` (http://localhost:3000).
- Dev : `npm run dev:server` (API :3000) + `npm run dev:client` (Vite :5173, proxy `/api`).
- Node n'est pas installé sur ce PC : une copie portable Node 20.18.1 est dans le scratchpad de la
  session (peut disparaître). Sinon installer Node 20 LTS.
- Render : `render.yaml` (build `npm install --include=dev && npm run build`, car Vite est en devDependencies).
- Repo : https://github.com/Sidne-Hawbett/musee-2046 · Site : https://musee-2046.onrender.com
  L'espace admin (`d7480ee` à `0df8ef2`) est local, **non poussé** à la dernière vérification.

## Structure

- `server/data/` : `oeuvres.json` (111 œuvres, dont 13 d'avant 2006, récit du Voyageur inclus),
  `salles.json` (7 salles), `epoques.json` (6 époques, dont « origines »), `annees.json` (titres
  2006–2046), `narration.json` (introduction et fin) ; `index.js` les lit. `server/db.js` : SQLite
  (`server/data/musee.db`, ignorée par git), **référence du contenu** : remplie depuis les JSON
  seulement si vide (`npm run contenu -- --reinitialiser` pour recharger, `npm run exporter` pour
  réécrire les JSON). La base contient les modifications admin : à sauvegarder. Routes :
  `/api/oeuvres`, `/api/oeuvres/:id`, `/api/salles`, `/api/recit`, `/api/epoques`, `/api/annees`,
  `/api/votes` (GET/POST, 1 vote/min/IP, ID validé), `/api/admin/*` (protégé, session en cookie).
- Admin : page `/admin` (non liée, noindex) ; `npm run admin:creer` / `admin:mot-de-passe` ;
  tests de sécurité `npm test` (`tests/admin.test.js`).
- Contenu : `npm run contenu` (`scripts/importer-contenu.js`) importe `contenu/` (non versionné,
  qui fait foi pour les œuvres qui en viennent ; ne jamais l'écrire).
- `client/src/` : `pages/` (une par route, la plupart chargées à la demande via `routes.jsx`),
  `components/` (FicheOeuvre unique, Planche = illustration SVG, CarteOeuvre, PanneauReglages…),
  `components/visite/` (galerie immersive en CSS : Scene, Baie, VisiteImmersive, Tiroir),
  `stores/` (Zustand : musee, memoire, reglages, interets, interface), `hooks/`, `utils/`,
  `styles/` (jetons dans `tokens.css`).

## État des fonctions

F1–F13 et F15 faits. **F14 (anglais) non fait.** Pas encore faits : audits Lighthouse/WAVE/NVDA,
section « sujets 2 et 3 / défis partenaires » (à compléter le 3 déc. à 16h39), captures d'écran
dans le README.

## Décisions et règles à respecter

- Visiteurs : aucune donnée personnelle, aucun compte visiteur, aucun texte libre ; état en
  `localStorage` uniquement. Un seul compte admin (le propriétaire) : mot de passe haché avec scrypt,
  en SQLite, créé en ligne de commande (`npm run admin:creer`), jamais de connexion Google.
- Accessibilité d'abord (WCAG 2.1 AA) : tout effet (flou/glitch, 3D, restauration, transitions) doit
  se couper via `reglages` (mouvement réduit, contraste élevé) ; l'effet ne touche jamais le texte.
- Images : photos libres et créditées dans `client/public/images/` ; sans photo, « planche »
  géométrique en SVG calculée depuis l'identifiant de l'œuvre (`utils/art.js`).
- Interface : thème clair par défaut (même sur un appareil en mode sombre), police Archivo.
- Narrateur « le Voyageur » : voix de la synthèse vocale du navigateur ; narration écrite à la main,
  à relire (n'ajoute aucun fait nouveau). Ajouts 3D/animations autorisés par l'utilisateur, à garder
  légers (pas de librairie 3D).
- Ne pas mettre `filter` sur un parent `preserve-3d` (aplatit la 3D).
- Chaque œuvre réelle / « origine en 2026 » doit avoir une source (sources écrites de mémoire,
  non vérifiées en ligne : relecture requise).
- Commits : finir par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Ne pas pousser
  (déclenche un déploiement Render) sans accord de l'utilisateur.
