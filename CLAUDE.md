# Musée 2046 — contexte du projet

Musée virtuel accessible des réussites de l'Humanité (2006–2046), pour la Nuit de l'Info 2026
(3 déc. 16h39 → 4 déc. 8h01). Projet mené seul par Mohamed Mahmoud Hawbett. Spécification :
« Cahier des charges – Musée 2046 (Nuit de l'Info 2026).pdf » (sur le Bureau, mis à jour pendant
la session : ajout de F15, comptes/Google exclus).

## Stack et lancement

- React + Vite + React Router (v7, mode librairie) + Zustand côté `client/` ; Node 20 + Express + SQLite
  côté `server/`. Reconstruction depuis Vue en cours : voir `PLAN-REACT.md`.
- Une commande : `npm install && npm run build && npm start` (http://localhost:3000).
- Dev : `npm run dev:server` (API :3000) + `npm run dev:client` (Vite :5173, proxy `/api`).
- Node n'est pas installé sur ce PC : une copie portable Node 20.18.1 est dans le scratchpad de la
  session (peut disparaître). Sinon installer Node 20 LTS.
- Render : `render.yaml` (build `npm install --include=dev && npm run build`, car Vite est en devDependencies).
- Repo : https://github.com/Sidne-Hawbett/musee-2046 · Site : https://musee-2046.onrender.com
  Le commit `c2ab70d` (narrateur, 3D, F15) est local, **non poussé** à la dernière vérification.

## Structure

- `server/data/` : `oeuvres.json` (28 œuvres), `salles.json` (7 salles), `narration.json` (récit du
  Voyageur) ; `index.js` les fusionne. Routes : `/api/oeuvres`, `/api/oeuvres/:id`, `/api/salles`,
  `/api/recit`, `/api/votes` (GET/POST, SQLite avec repli mémoire, 1 vote/min/IP, ID validé).
- `client/src/` : `views/` (Accueil, Frise, Plan, Salle, Oeuvre, VisiteGuidee, Recherche, Quiz,
  CoupDeCoeur, APropos, Accessibilite, VingtAns, Introuvable), `components/` (FicheOeuvre unique,
  CarteOeuvre, CouloirTemps 3D, PanneauAccessibilite, LectureAudio, JaugeMemoire…),
  `stores/` (musee, memoire, reglages, interets), `directives.js` (`v-incline`, `v-apparait`).

## État des fonctions

F1–F13 et F15 faits. **F14 (anglais) non fait.** Pas encore faits : audits Lighthouse/WAVE/NVDA,
section « sujets 2 et 3 / défis partenaires » (à compléter le 3 déc. à 16h39), captures d'écran
dans le README.

## Décisions et règles à respecter

- Aucune donnée personnelle, aucun compte, aucun texte libre ; état en `localStorage` uniquement.
- Accessibilité d'abord (WCAG 2.1 AA) : tout effet (flou/glitch, 3D, restauration, transitions) doit
  se couper via `reglages` (mouvement réduit, contraste élevé) ; l'effet ne touche jamais le texte.
- Images : illustrations générées en CSS (pictogramme + dégradé), pas de fichiers image.
- Narrateur « le Voyageur » : voix de la synthèse vocale du navigateur ; narration écrite à la main,
  à relire (n'ajoute aucun fait nouveau). Ajouts 3D/animations autorisés par l'utilisateur, à garder
  légers (pas de librairie 3D).
- Ne pas mettre `filter` sur un parent `preserve-3d` (aplatit la 3D).
- Chaque œuvre réelle / « origine en 2026 » doit avoir une source (sources écrites de mémoire,
  non vérifiées en ligne : relecture requise).
- Commits : finir par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Ne pas pousser
  (déclenche un déploiement Render) sans accord de l'utilisateur.
