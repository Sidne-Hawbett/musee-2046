# Musée 2046: React rebuild plan

Goal: rebuild the client in **React**, keep **Node.js + Express**, and make **SQLite** the real data store. The site must look like a professional museum website, not a "vibe-coded" one. The visual reference is the virtual tour of the Museum of the American Revolution (museumvirtualtour.org): an immersive full-screen room, a navigation panel listing the galleries on the left, a dark-red title bar at the bottom, and round prev/next/close buttons.

Read `CLAUDE.md` first. All of its rules still apply:
- no personal data, `localStorage` only
- WCAG 2.1 AA, and every effect can be switched off
- no image files
- no 3D library
- do not put `filter` on a `preserve-3d` parent
- commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
- **never push**

All UI text stays in French. Content lives in `server/data/*.json`: 28 œuvres, 7 salles, and the Voyageur narration. Never invent facts, and keep every source.

Work **phase by phase**. At the end of each phase: run `npm run build`, fix any errors, check the result in the browser (`npm start` → http://localhost:3000), and make **one local commit** per phase.

---

## Phase 0: Setup ✅
- Remove Vue: `vue`, `vue-router`, `pinia`, `@vitejs/plugin-vue`, and all `.vue` files. Keep the old views only as a reference until they are ported. Delete them at the end of Phase 5.
- Add `react`, `react-dom`, `react-router-dom` (v7, library mode with `createBrowserRouter`), `zustand`, and `@vitejs/plugin-react`.
- Fonts, self-hosted through Vite (no third-party requests):
  - `@fontsource-variable/source-serif-4` for headings and labels
  - `@fontsource-variable/inter` for the UI
  - `@fontsource/atkinson-hyperlegible` for the "police lisible" option
- Move `better-sqlite3` from `optionalDependencies` to `dependencies`.
- `vite.config.js`: React plugin, same root, outDir and `/api` proxy as now. Entry: `client/index.html` → `src/main.jsx`, with `<div id="root">`.
- Update the "Sous le capot" text in the README, CLAUDE.md and the À propos page to say React.

## Phase 1: Server on SQLite ✅
- New `server/db.js`: opens `server/data/musee.db` (add `server/data/*.db*` to `.gitignore`) with WAL mode.
- Tables:
  - `salles`: `id`, `ordre`, `nom`, `sous_titre`, `description`, `emoji`, `couleur`, `speciale`
  - `oeuvres`: `id`, `titre`, `annee` (nullable), `salle`, `type`, `emoji`, `alt`, `texte`, `facile`, `origine2026`, `sources` (JSON text), `visite` (JSON text), `narration`
  - `votes`: `oeuvre_id` PK, `total`
- At startup, re-seed `salles` and `oeuvres` from the JSON files in a single transaction (the JSON files stay the source of truth). `votes` persists across restarts.
- Routes keep **exactly the same JSON shapes and URLs** as today: `/api/oeuvres` (sorted by year, nulls last), `/api/oeuvres/:id`, `/api/salles` (with `nombreOeuvres`), `/api/recit`, `/api/votes` GET/POST. Keep the ID validation, the 1 vote/min/IP rate limit, helmet, compression and the SPA fallback.
- Remove `votesStore.js` and its memory fallback.
- Check: `curl` every route.

## Phase 2: Design system ✅
Professional museum look. **Avoid**:
- emoji as visuals (an emoji may stay only in the hidden data)
- rainbow gradients and glowing pills
- purple "AI" styling
- cards with heavy shadows

**Palette** (CSS custom properties in `src/styles/tokens.css`):
- Navy ink: `--navy-900 #0e1726`, `--navy-800 #16233a`, `--navy-700 #22345a` (used for nav items, like the reference)
- Oxblood (main accent: title bar and primary buttons): `--oxblood #8c2a2a`, hover `#a3342f`
- Parchment: `--paper #f5f0e6`, `--paper-2 #fbf8f1`, ink text `#1b1f27`, muted `#5a5f6b`
- Brass hairlines and details: `--brass #b08d57`
- Salle colors come from `salles.json`.

**Themes**: `auto | clair | sombre | contraste`, set through `data-theme` on `<html>`. Check that text contrast is at least 4.5:1 in every theme.

**Typography**:
- Source Serif 4 for headings: large and tight, with optical sizing.
- Inter for UI and body text.
- Small-caps / uppercase letter-spaced eyebrows ("SALLE 03 · ESPACE").
- Thin hairline rules instead of boxes.
- A generous 12-column grid with max-width around 1200px.

**Generative artwork plates** (`src/utils/art.js` + `components/Planche.jsx`):
- Replace the emoji illustrations with a deterministic **inline SVG composition** seeded by the œuvre `id`, built from the salle color plus the navy, paper and brass tokens. The motif varies with the seed: concentric arcs, a sun disc with horizon, a striped field, a dot grid, an orbit, or diagonal bands.
- The year is set as a large serif numeral in a corner.
- The SVG has `role="img"` and an `aria-label` taken from `oeuvre.alt`.
- This is not an image file, so it respects the CLAUDE.md rule.
- The "souvenirs qui s'effacent" effect blurs **only** the SVG, and only while the œuvre is not visited and `effacementActif` is true.

**Icons**: one small inline-SVG icon set (`components/Icone.jsx`): arrows, close, plus, minus, fullscreen, captions, audio, settings, text/fiche, menu.

## Phase 3: App shell, state and shared components ✅
- Zustand stores, ported one-to-one from the Pinia stores in `client/src/stores/`, with the same localStorage keys so existing progress is kept:
  - `musee`: loading the API data
  - `memoire`: visited works, gauge, final message
  - `reglages`: every option, `prefers-reduced-motion` and `prefers-contrast` handling, applied to `<html>`
  - `interets`: F15, including the composed guided-visit logic
- `App.jsx`:
  - skip link
  - header and footer, both hidden on the immersive routes
  - `<main tabIndex=-1>`; on route change, move focus there and announce the page title in an `aria-live` region
  - document title `X · Musée 2046`
  - error state with a retry button
  - the Konami code → `/vingt-ans`
  - `MessageFinal` modal when every work has been visited
- Header:
  - wordmark "MUSÉE 2046" in the serif, with a small tagline
  - nav: Visiter, Visite guidée, Collection (frise), Salles, Rechercher, Quiz, Coup de cœur
  - an "Accessibilité" button that opens the settings dialog
  - an oxblood "Entrer dans le musée" CTA
  - a burger `<details>` menu on mobile
- Footer: navy, three columns of links, and a credit line.
- Shared components:
  - `PanneauReglages`: a `<dialog>` port of `PanneauAccessibilite.vue`
  - `LectureAudio` / `useParole` hook: Web Speech port of `LectureAudio.vue`, keeping the Voyageur voice settings
  - `CarteOeuvre`: plate thumbnail plus a "cartel" (museum label) with the salle eyebrow in the salle color, serif title, year, a type tag with a hairline border, and a "Souvenir restauré" mark when visited
  - `FicheOeuvre`: port of `FicheOeuvre.vue`
  - `JaugeMemoire`

## Phase 4: Immersive tour (the centerpiece), `/visite/:salle?/:oeuvre?` ✅
A full-screen view like the reference screenshot, built **only with CSS and SVG**.

- **Scene**: a long gallery wall that the camera pans along.
  - Bay 0 is the salle entrance: the salle name is "painted" in large serif on the wall, with its sous-titre. It is decorative and `aria-hidden`, because the HUD carries the real text.
  - Then there is one bay per œuvre.
  - Wall: the salle color mixed with navy (`color-mix`), with a wainscot band and a baseboard.
  - Floor: a dark perspective gradient with a faint reflection.
  - Each frame has a soft spotlight cone from the ceiling (radial and linear gradients).
  - Frames are a thick dark frame, a paper mat and a `Planche`, plus a small cartel plaque underneath with the title and year as real text.
  - The camera is `translateX` to centre the focused bay, plus `scale` for zoom on a wrapper, with smooth transitions.
  - Optional light parallax on the floor lines. Do **not** use a 3D library.
- **HUD**, matching the reference layout:
  - **Top-left**: a card with the parchment logo block (wordmark), then a vertical list of the 7 salles as navy buttons with a thin light border. The active salle is inverted (paper background, navy text). On narrow screens it collapses to a "Salles" button.
  - **Bottom-left**: a square navy monogram tile, then the oxblood title bar ("Salle · 2/5" eyebrow and the current œuvre title in serif), then black `−` / `+` zoom buttons.
  - **Bottom-right**: round buttons. Close is oxblood with ✕ and returns to `/`; Previous and Next are dark with a white ring.
  - **Right column**: round dark buttons for Sous-titres (caption strip), Écouter (speech), Fiche (opens the drawer) and Réglages (the settings dialog), plus a fullscreen toggle at the top-right using the Fullscreen API.
  - **Caption strip** above the bottom bar: the Voyageur memory (`narration`), or the guide comment in guided mode. Toggled on and off, and the choice is persisted.
  - **Drawer**: a right-side parchment panel holding `FicheOeuvre`, or the salle description on bay 0. Esc closes it, focus is trapped while it is open, and focus returns to the opener.
- **Interaction**:
  - ←/→ for prev/next, which continues into the next or previous salle at the ends
  - `+`/`−` for zoom
  - `F` for the fiche, Esc to close
  - swipe or drag left and right with pointer events
  - each frame is a `<button>` that focuses it
- Focusing an œuvre calls `memoire.visiter(id)`; the plate "restores" from blurred to sharp. The URL updates (`/visite/espace/ingenuity-mars`) so it can be shared.
- **Accessibility**:
  - visually hidden `h1` "Visite immersive : {salle}"
  - `aria-live` announcement "Œuvre 2 sur 5 : {titre}, {année}"
  - every control labelled
  - a visible "Version texte de la salle" link to `/salles/:id`
  - reduced motion: no transitions or parallax
  - high contrast: flat black wall, white outlines, no spotlights
- **Guided mode** `/visite-guidee/:etape`: reuses the same scene component with a sequence equal to `interets.visite` (port the logic). The current step's salle is shown and focused on that œuvre, and the caption shows `guide`. The bar shows "Étape n / N", and Next past the last step goes to the end screen.
  - `/visite-guidee` (no step) is a normal intro page that presents the Voyageur and shows the personalised selection.
  - The end screen shows the score and links to Quiz, Collection and Vote.

## Phase 5: Pages ✅
Port every page with the new design. Keep all features of F1–F13 and F15.

- **Accueil**:
  - Navy hero, split in two. Left: eyebrow "Nuit de l'Info 2026 · Exposition permanente", a large serif H1, the lead text, and two CTAs ("Entrer dans le musée" in oxblood → `/visite`, and "Visite guidée du Voyageur" outlined). Right: a live miniature of a gallery bay, reusing the scene's bay component statically.
  - An info strip with hairline separators: 28 œuvres · 7 salles · 2006–2046 · souvenirs restaurés x/28.
  - The Voyageur intro as a large pull-quote with "Écouter".
  - A salles grid of cards: color plate, "SALLE 01", serif name, sous-titre, count.
  - The F15 interests chooser as a clean checkbox grid.
  - A teaser for the collection timeline.
  - Drop the old CouloirTemps 3D, or keep it as an optional setting only if it ports cleanly. The setting `couloir3d` can then control the hero bay's parallax instead.
- **Frise / Collection** (`/frise`):
  - A horizontal "nuage de points" axis 2006–2046: one dot per œuvre, colored by salle and stacked by year. Each dot is a link with an accessible name. The 2026 line is marked "aujourd'hui".
  - Below the axis, three sections (Le réel / Le futur plausible / Hors du temps) as card grids.
  - Interest-based highlighting.
- **Salles** (`/salles`): an architectural **floor plan** built with CSS grid. Top row: climat, santé, espace. A central "Couloir du temps" links to the frise. Bottom row: numérique, société, insolite, science-fiction. Each room is a link showing its number, name, count and visited progress. It must be a semantic list, and interest salles go first in DOM order.
- **Salle** (`/salles/:id`): a color band header, the description, an "Entrer dans la salle" button → `/visite/:id`, and a card grid.
- **Oeuvre** (`/oeuvres/:id`): two columns, a large framed plate with its cartel on one side and the `FicheOeuvre` content on the other. Previous/next within the salle, and "Voir dans la salle" → `/visite/:salle/:id`. Marks the work visited.
- **Recherche, Quiz, Coup de cœur (vote, live ranking every 10 s), À propos (list all sources), Accessibilité (declaration), VingtAns (candles easter egg), Introuvable**: port the content **as is**, with only the styling restyled. Copy the texts from the old `.vue` files.

## Phase 6: Polish and checks ✅ (Lighthouse not run)
- Responsive at 375, 768 and 1280+ widths. The immersive HUD must still work on mobile.
- Keyboard-only walkthrough of every page and of the tour.
- Test the reduced-motion and high-contrast themes at 175% text size.
- No console errors. `npm run build` passes.
- Run Lighthouse accessibility from Chrome DevTools if possible, and note the score in the README.
- Update the README (stack, launch, feature list) and CLAUDE.md (new structure, React).
- Final local commit. Then **stop and report to the user** that the site is ready to test with `npm install && npm run build && npm start`. Do not push.

## Photos (folded into Phases 1–4) ✅
- Optional `image: { fichier, alt, credit, licence, source }` per œuvre (JSON column, returned by the API).
- Files in `client/public/images/oeuvres/`, served directly so replacing one needs no rebuild.
- Photo replaces the plate on the wall, cards and fiche, with a credit line; `Planche` is the fallback.

## Phase 7: Le cadran du temps ✅ (sauf CLAUDE.md, à valider par l'utilisateur ; grésillement sonore optionnel non fait)
- A radio-tuner style time dial to travel between eras. Each era changes colors, texture and accents of the whole site; the layout never changes.
- Data: `server/data/epoques.json`, seeded into SQLite, served at `GET /api/epoques` (id, nom, debut, fin, accroche, theme tokens). Eras: 2006-2015 "L'ère du smartphone", 2016-2026 "Aujourd'hui" (default, current palette), 2027-2036 "La transition", 2037-2046 "L'horizon", `hors-du-temps`. Room left for a future `origines` era, no content.
- `components/CadranTemps.jsx`: real range input, arrows = one year, PageUp/PageDown = one era, `aria-valuetext`, drag/click/scroll snap to eras, plus a visible list of era buttons. Slim fixed bar on every page; above the bottom bar in the tour. Era stored in `localStorage` (Zustand `epoque`).
- Theming: `data-epoque` on `<html>`; contrast and explicit clair/sombre settings win. Every palette passes 4.5:1.
- Short tuning transition (noise and scanlines, ~400 ms, never over text), off with reduced motion or high contrast, with a setting. No sound by default.
- Choosing an era highlights and scrolls the frise, moves the tour to the era's first work, pre-filters search; announced in an aria-live region.
- Check at 375 and 1280 px, keyboard only, every theme. Update README and CLAUDE.md. Never push.
- Addition ✅: background photo per era (`client/public/images/epoques/<id>.jpg`) and optional room backdrops (`images/salles/<id>.jpg`), optional `image` credits in `epoques.json` / `salles.json`, veil keeping 4.5:1, crossfade, removed in contrast mode, credits on À propos and a « ⓘ Photo » toggle. Photos themselves still to be copied from `contenu/` once produced.
- Additions ✅: faded memories as sepia and grain (replaces the blur), giant era numerals, slow background movement, direction-aware time-travel transition (~800 ms) with spinning dial counter, loading screen. Each has a switch and is off with reduced motion and high contrast.
