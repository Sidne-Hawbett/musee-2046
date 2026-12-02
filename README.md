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
| F1 | Accueil, visite libre ou guidée | ✅ |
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
| F14 | Version anglaise | ⏳ non fait |

## Choix techniques

- **Interface** : Vue 3 (Composition API) + Vite, Vue Router (une URL par salle et par œuvre),
  Pinia (œuvres visitées et réglages, sauvegardés dans `localStorage`).
- **Serveur** : Node.js + Express, helmet (en-têtes de sécurité), compression,
  express-rate-limit (un vote par visiteur et par minute).
- **Contenu** : `server/data/oeuvres.json` et `server/data/salles.json`, modifiables sans
  toucher au code.
- **Vote** : SQLite via `better-sqlite3` (repli en mémoire si indisponible).
- **Éco-conception** : polices système, aucune image à télécharger (illustrations générées en
  CSS), chargement différé des pages, pas de vidéo.
- **Vie privée** : aucun compte, aucun cookie, aucune donnée personnelle, aucune saisie libre.

## API

- `GET /api/oeuvres` · `GET /api/oeuvres/:id` · `GET /api/salles`
- `GET /api/votes` · `POST /api/votes` (`{ "oeuvreId": "..." }`)

## Hébergement (Render)

Service web Node, commande de build `npm install && npm run build`, commande de démarrage
`npm start`. Sur l'offre gratuite, le disque est effacé à chaque déploiement : les votes
repartent de zéro.

## Licence

MIT, voir [LICENSE](LICENSE). Sources des œuvres : page « À propos » du site.
