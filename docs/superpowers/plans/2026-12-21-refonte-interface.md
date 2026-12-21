# Refonte de l'interface — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformer l'écran de carte actuel en écran de jeu (carte vivante, bandeau, panneau à onglets, objectifs, calques) avec la nouvelle identité « grandes gares », sur le Mode libre.

**Architecture:** On garde l'app Svelte 5, MapLibre, le contrôleur de l'éditeur et le stockage. Une classe `GameSession` regroupe les états aujourd'hui créés dans `MapView.svelte` (éditeur, demande, calques, sauvegarde) plus l'horloge et l'état de l'interface ; un nouvel écran `GameScreen` l'affiche. Le moteur gagne deux calculs purs : la part du train par commune et la position des trains.

**Tech Stack:** Svelte 5 (runes), TypeScript strict, Vite 8, MapLibre GL 6, Vitest 5 (environnement `node`), Playwright 1.63, pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-21-refonte-interface-design.md` · maquettes : l’artefact privé « Rails de France — maquettes »

## Global Constraints

- **Aucun attribut `style="…"` ni `<style>`/`<script>` en ligne dans le HTML servi** : la CSP de production est `style-src 'self'; font-src 'self'` (`deploy.sh`, ligne 659). Valeurs dynamiques par la directive Svelte `style:propriété={…}` ou `style:--variable={…}` (CSSOM, autorisé), jamais en chaîne d'attribut.
- Aucune ressource tierce à l'exécution : polices empaquetées par Vite depuis `@fontsource-variable/*` (OFL).
- Tout texte visible passe par `apps/web/src/i18n/fr.ts` et `t()`.
- Couleurs exactes : encre `#13213A`, papier `#FFFDF8`, terre `#F3EEE3`, mer `#CFE3E8`, jaune signal `#FFC93C`, rouge `#D7263D`, bleu `#1F5FBF`, ambre `#F0A202`, sarcelle (train) `#13897F`, orange (voiture) `#E4703A`.
- Polices : Archivo (titres, `font-stretch` réduit), Inter (texte), JetBrains Mono (chiffres).
- Contraste AA (4,5:1) pour tout texte, thème clair et sombre.
- Les raccourcis existants restent (T, V, L, B, Ctrl+Z, Ctrl+Maj+Z, Ctrl+Y, Entrée, Échap, Retour arrière, Suppr) ; ajouts : 1, 2, 3, S, D, ?.
- `pnpm check` vert à chaque commit ; Conventional Commits en français ; une PR par tâche (branche `feature/<sujet>` depuis la branche de travail) ; couverture du moteur ≥ 80 %.
- Chaque décision d'architecture nouvelle = une ADR dans `docs/DECISIONS.md` (numérotation à partir d'ADR-031).
- Fluidité : déplacement et zoom de la carte à 60 i/s avec 50 lignes ; mise à jour des trains au plus 10 fois par seconde, aucune en pause ou si l'onglet est masqué.
- `prefers-reduced-motion: reduce` : trains immobiles (positionnés à l'heure courante, sans animation), pas de transitions de panneaux.

## Review Focus

1. **Demande indisponible** (pas de `communes.json`, comme dans les fixtures E2E sans demande) : bandeau, bulles et onglets Gares / Statistiques affichent « Demande indisponible » au lieu de 0 ou NaN. Test : Task 6 (`hudFigures` avec `demand = null`) et Task 11 (`demandBubbles` avec `shares = null`).
2. **Ligne sans horaire** (gares non reliées, matériel incompatible) : aucun train dessiné, aucune exception dans `trainsAt`. Test : Task 4 et Task 12.
3. **Raccourcis pendant la saisie** : taper « 1 », « d » ou « ? » dans le champ Nom d'une gare ne change ni d'outil ni d'onglet. Test : Task 7 (unitaire `typing: true` et E2E).
4. **Réseau vide** : onglets Lignes, Gares, Finances et Statistiques montrent un état vide explicatif, pas un tableau vide. Test : Tasks 8, 9 et 10 (E2E sur carte neuve).
5. **Panneau replié puis raccourci** : `B` ouvre l'onglet Statistiques même panneau replié (il le déplie). Test : Task 7.

---

### Task 1: Identité — polices et jetons

**Files:**

- Modify: `apps/web/package.json` (dépendances `@fontsource-variable/archivo`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`)
- Modify: `apps/web/src/main.ts` (imports des feuilles de police)
- Modify: `apps/web/src/styles/tokens.css`, `apps/web/src/styles/base.css`
- Test: `apps/web/src/styles/tokens.test.ts`
- Modify: `docs/DECISIONS.md` (ADR-031 — Polices auto-hébergées par Fontsource)

**Interfaces:**

- Produces (variables CSS, utilisées par toutes les tâches suivantes) : `--ink`, `--paper`, `--land`, `--sea`, `--signal-yellow`, `--line-a` (`#D7263D`), `--line-b` (`#1F5FBF`), `--line-c` (`#F0A202`), `--line-d`, `--line-e`, `--rail` (`#13897F`), `--car` (`#E4703A`), `--font-display`, `--font-sans`, `--font-mono`, `--border-strong` (`2px solid var(--ink)`), `--shadow-block` (`4px 4px 0 var(--ink)`), `--radius-l` (`14px`). Les anciens noms (`--bg`, `--surface`, `--text`, `--text-muted`, `--border`, `--accent`, `--accent-contrast`, `--signal`) restent définis et pointent vers les nouvelles valeurs, pour que les composants non encore refondus ne cassent pas.

- [ ] **Step 1: Écrire le test qui échoue** — `tokens.test.ts` lit `tokens.css` (`readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')`) et vérifie, pour chaque couleur des Global Constraints, une ligne `--<nom>: <valeur>;` dans le bloc `:root` clair (insensible à la casse), la présence de `--font-display`, `--font-sans`, `--font-mono`, et que les deux blocs sombres (`prefers-color-scheme: dark` et `[data-theme='dark']`) définissent les mêmes noms de variables.
- [ ] **Step 2: Lancer** `pnpm --filter @trains/web test -- tokens` → FAIL (variables absentes).
- [ ] **Step 3: Installer les polices** `pnpm --filter @trains/web add @fontsource-variable/archivo @fontsource-variable/inter @fontsource-variable/jetbrains-mono`, puis importer dans `main.ts` la feuille d'Archivo qui porte l'axe `wdth` (lister `node_modules/@fontsource-variable/archivo/*.css` pour la trouver) et les `index.css` d'Inter et de JetBrains Mono.
- [ ] **Step 4: Réécrire `tokens.css`** (valeurs claires ci-dessus ; thème sombre : encre `#0C1729` en fond de bandeau, papier `#1D232D`, terre `#151A21`, mer `#0D2231`, texte `#EEF0F3`, chiffres jaunes inchangés) et `base.css` (`body { font-family: var(--font-sans) }`, titres `var(--font-display)`, classe utilitaire `.figure { font-family: var(--font-mono); font-variant-numeric: tabular-nums }`).
- [ ] **Step 5: Lancer** le test → PASS ; `pnpm check` → vert ; `pnpm --filter @trains/web build` → aucune requête vers un domaine tiers dans `dist/` (`grep -r "fonts.g" apps/web/dist` ne renvoie rien).
- [ ] **Step 6: Écrire ADR-031** (contexte CSP `font-src 'self'`, choix Fontsource, poids ajouté).
- [ ] **Step 7: Commit** `feat(web): identité grandes gares, polices auto-hébergées et jetons`

### Task 2: Composants d'interface

**Files:**

- Create: `apps/web/src/ui/Button.svelte`, `Segmented.svelte`, `Chip.svelte`, `Tabs.svelte`, `Panel.svelte`, `StatTile.svelte`, `DataTable.svelte`, `Tooltip.svelte`, `Dialog.svelte`, `ProgressBar.svelte`, `BarChart.svelte`, `Toaster.svelte`, `icons.ts` (chemins SVG en trait des outils et onglets)
- Create: `apps/web/src/ui/charts.ts`, `apps/web/src/ui/toasts.svelte.ts`
- Test: `apps/web/src/ui/charts.test.ts`, `apps/web/src/ui/toasts.test.ts`

**Interfaces:**

- Produces :
  - `Button` props `{ variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; pressed?: boolean; disabled?: boolean; label?: string /* aria-label si icône seule */; onclick?: () => void; children: Snippet }`.
  - `Segmented<T extends string>` props `{ label: string; options: { value: T; label: string }[]; value: T /* $bindable */ }` — rendu `role="radiogroup"` avec `aria-label={label}`.
  - `Chip` props `{ label: string; pressed: boolean; ontoggle: () => void; swatch?: string; dashed?: boolean }` — bouton `aria-pressed`.
  - `Tabs` props `{ label: string; items: { id: string; label: string; short: string; icon: string /* path SVG */ }[]; selected: string /* $bindable */; panel: Snippet<[string]> }` — `role="tablist"`, flèches gauche/droite, Début/Fin, `aria-controls`.
  - `Panel` props `{ label: string; children: Snippet; class?: string }` — `<section aria-label>` avec `--border-strong` et `--shadow-block`.
  - `StatTile` props `{ label: string; value: string; tone?: 'default' | 'highlight'; hint?: string /* affiché par Tooltip */ }`.
  - `DataTable<R>` props `{ label: string; columns: { key: string; label: string; numeric?: boolean; cell: (row: R) => string }[]; rows: R[]; sortKey?: string /* $bindable */; onrowclick?: (row: R) => void; empty: string }` — `<table>` avec `<caption>` masquée, en-têtes triables par bouton (`aria-sort`), texte `empty` si `rows` vide.
  - `Tooltip` props `{ text: string; children: Snippet }` — affiché au survol et au focus, relié par `aria-describedby`.
  - `Dialog` props `{ open: boolean /* $bindable */; title: string; children: Snippet }` — `<dialog>` natif, `showModal()`, Échap ferme.
  - `ProgressBar` props `{ value: number /* 0..1 */; label: string; color?: string }` — `role="progressbar"`.
  - `BarChart` props `{ label: string; bars: { label: string; value: number; color?: string }[]; format: (v: number) => string }`.
  - `barLayout(values: readonly number[], width: number, height: number, gap: number): { x: number; y: number; w: number; h: number }[]` dans `charts.ts`.
  - `class ToastQueue { items: { id: number; text: string; kind: 'info' | 'error' }[]; push(text: string, kind?: 'info' | 'error', ttlMs?: number): number; dismiss(id: number): void }` et l'instance `toasts` dans `toasts.svelte.ts`.

- [ ] **Step 1: Tests qui échouent.** `charts.test.ts` : `barLayout([0, 50, 100], 300, 100, 10)` renvoie 3 barres de largeur `(300 - 2*10)/3`, hauteurs `0, 50, 100`, `y = 100 - h` ; valeurs toutes nulles → hauteurs 0 sans division par zéro ; valeurs négatives traitées comme 0. `toasts.test.ts` (avec `vi.useFakeTimers()`) : `push('a')` ajoute un élément, il disparaît après `ttlMs` (défaut 5000) ; `dismiss(id)` l'enlève tout de suite ; au plus 3 toasts visibles (le plus ancien sort).
- [ ] **Step 2: Lancer** `pnpm --filter @trains/web test -- ui` → FAIL.
- [ ] **Step 3: Implémenter** `charts.ts` et `toasts.svelte.ts`, puis les composants (styles dans leur bloc `<style>`, jamais d'attribut `style=`; couleur variable par `style:--swatch={swatch}`).
- [ ] **Step 4: Lancer** les tests → PASS ; `pnpm check` → vert.
- [ ] **Step 5: Commit** `feat(web): composants d'interface et graphiques SVG`

### Task 3: Moteur — part du train par commune

**Files:**

- Modify: `packages/engine/src/demand.ts`
- Test: `packages/engine/src/demand.test.ts`
- Modify: `docs/MODELE-ECONOMIQUE.md` (section Demande : une phrase sur la part par commune)

**Interfaces:**

- Produces : `assignZones(zones: readonly Zone[], stations: readonly DemandStation[], radiusM?: number): (string | null)[]` (gare de rabattement de chaque zone, même ordre que `zones`), réutilisée par `catchments`. `DemandResult.zoneShares: number[]` — même longueur et même ordre que `zones`, part du train dans `[0, 1]` : pour une zone rabattue sur la gare `g`, `Σ_j railTrips(g→j) / Σ_j marketTrips(g→j)` ; 0 pour une zone non rabattue ou une gare sans marché.

- [ ] **Step 1: Tests qui échouent** dans `demand.test.ts` : `zoneShares.length === zones.length` ; une zone à plus de 20 km de toute gare desservie vaut `0` ; deux zones rabattues sur la même gare ont la même part ; sur le cas existant de deux gares reliées, la part d'une zone rabattue est strictement entre 0 et 1 et égale à `railTripsPerDay / marketTripsPerDay` (deux gares seulement, donc une seule relation) à 1e-9 près ; sans ligne, toutes les parts valent 0.
- [ ] **Step 2: Lancer** `pnpm --filter @trains/engine test -- demand` → FAIL.
- [ ] **Step 3: Implémenter** `assignZones` (corps actuel de la boucle de `catchments`), faire appeler `catchments` dessus, cumuler marché et trajets train par gare d'origine dans la boucle des couples, puis remplir `zoneShares`.
- [ ] **Step 4: Lancer** les tests et la couverture `pnpm --filter @trains/engine test:coverage` → PASS, ≥ 80 %.
- [ ] **Step 5: Commit** `feat(engine): part du train par commune`

### Task 4: Moteur — position des trains

**Files:**

- Create: `packages/engine/src/trains.ts` (exporté par `index.ts`)
- Test: `packages/engine/src/trains.test.ts`

**Interfaces:**

- Produces :

  ```ts
  export interface TrainService {
    lineId: string;
    /** Abscisse curviligne de chaque arrêt le long de l'itinéraire (m), croissante. */
    stopDistancesM: readonly number[];
    stops: readonly TimetableStop[]; // horaire d'un train, sens aller
    headwayMin: number;
    firstDepartureMin: number; // minutes depuis minuit
    lastDepartureMin: number;
  }
  export interface TrainPosition {
    lineId: string;
    distanceM: number;
    direction: 0 | 1;
  }
  export function trainsAt(services: readonly TrainService[], minuteOfDay: number): TrainPosition[];
  ```

  Sens retour : mêmes temps en miroir, mêmes heures de départ depuis l'autre terminus. Entre deux arrêts, position interpolée linéairement dans le temps ; à l'arrêt (entre `arrivalS` et `departureS`), position de l'arrêt.

- [ ] **Step 1: Tests qui échouent** : une ligne de 2 arrêts à 0 et 10 000 m, trajet 600 s, départs toutes les 60 min de 6 h à 22 h : à 6 h 05 un train aller à 5 000 m et un train retour à 5 000 m (`direction` 1) ; à 5 h 59 aucun train ; à 22 h 09 encore deux trains, à 22 h 11 aucun ; à 6 h 00 position 0 (aller) ; cadence 30 min et trajet 70 min → 3 trains aller simultanés à 7 h 30 ; `services` vide ou `stops` d'un seul arrêt → `[]`.
- [ ] **Step 2: Lancer** `pnpm --filter @trains/engine test -- trains` → FAIL.
- [ ] **Step 3: Implémenter** `trainsAt` (pour chaque départ `d` de la plage tel que `d ≤ t < d + durée`, chercher l'intervalle de l'horaire contenant `t − d`).
- [ ] **Step 4: Lancer** → PASS, couverture ≥ 80 %.
- [ ] **Step 5: Commit** `feat(engine): position des trains à une heure donnée`

### Task 5: Session de jeu et horloge

**Files:**

- Create: `apps/web/src/game/session.svelte.ts`, `apps/web/src/game/clock.svelte.ts`
- Modify: `apps/web/src/map/MapView.svelte` (reçoit `session` en prop au lieu de créer ses états)
- Modify: `apps/web/src/pages/MapPage.svelte`
- Test: `apps/web/src/game/clock.test.ts`
- Modify: `docs/DECISIONS.md` (ADR-032 — Session de jeu partagée par l'écran)

**Interfaces:**

- Produces :

  ```ts
  export type Speed = 'pause' | 'x1' | 'x4' | 'x16';
  export const SPEED_FACTOR: Record<Speed, number>; // minutes de jeu par minute réelle : pause 0, x1 60, x4 240, x16 960 (à ×1, une journée dure 24 min)
  export class GameClock {
    minuteOfDay: number; // $state, 0 ≤ … < 1440, départ 360 (6 h)
    day: number; // $state, jours écoulés depuis le début
    speed: Speed; // $state, défaut 'x1'
    advance(realMs: number): void; // ajoute realMs * facteur / 60000 minutes, passe minuit
    setSpeed(speed: Speed): void;
  }
  export type PanelTab = 'build' | 'lines' | 'stations' | 'finance' | 'stats' | 'game';
  export class GameSession {
    readonly editor: EditorStore;
    readonly demand: DemandModel;
    readonly overlays: OverlayManager;
    readonly persistence: GamePersistence;
    readonly clock: GameClock;
    tab: PanelTab; // $state, défaut 'build'
    panelOpen: boolean; // $state, défaut true
    goalsOpen: boolean; // $state, défaut true
    openTab(tab: PanelTab): void; // sélectionne et déplie le panneau
    // ajoutés plus loin : focus(position) en Task 9, heat en Task 11
    dispose(): void; // flush sauvegarde, libère le worker
  }
  ```

  En Mode libre l'horloge ne sert qu'à l'animation (aucun effet sur les calculs).

- [ ] **Step 1: Tests qui échouent** (`clock.test.ts`) : à `x1`, `advance(60_000)` ajoute 60 minutes ; `pause` n'avance pas ; partir de 23 h 30 et avancer de 60 minutes donne 0 h 30 et `day + 1` ; `x16` sur 1 000 ms ajoute 16 minutes ; `advance` avec une durée négative ne fait rien.
- [ ] **Step 2: Lancer** `pnpm --filter @trains/web test -- clock` → FAIL.
- [ ] **Step 3: Implémenter** `clock.svelte.ts` puis `session.svelte.ts` ; déplacer dans `GameSession` la création de `EditorStore`, `DemandModel`, `OverlayManager`, `GamePersistence` aujourd'hui dans `MapView.svelte` ; `MapView` prend `{ session }` et garde la carte, le contrôleur et ses effets.
- [ ] **Step 4: Lancer** tests, `pnpm check` et `pnpm --filter @trains/web e2e` → tout vert (comportement inchangé).
- [ ] **Step 5: ADR-032** puis **Commit** `refactor(web): session de jeu et horloge`

### Task 6: Coquille de l'écran de jeu et bandeau

**Files:**

- Create: `apps/web/src/game/GameScreen.svelte`, `apps/web/src/game/Hud.svelte`, `apps/web/src/game/hud.ts`
- Modify: `apps/web/src/pages/MapPage.svelte` (rend `GameScreen`, plus d'en-tête propre)
- Modify: `apps/web/src/i18n/fr.ts` (clés `hud.*`)
- Test: `apps/web/src/game/hud.test.ts`

**Interfaces:**

- Consumes : `GameSession`, `GameClock` (Task 5), `networkKpis` (`demand/kpis.ts`), `formatMoney` (`editor/money.ts`).
- Produces :

  ```ts
  export interface HudFigures {
    railShare: number | null; // railTripsPerDay / marketTripsPerDay, null sans demande ou marché nul
    capex: string;
    balance: string | null;
    tripsPerDay: string | null;
    co2: string | null;
  }
  export function hudFigures(kpis: NetworkKpis, demand: DemandResult | null): HudFigures;
  export function formatClock(minuteOfDay: number): string; // « 07:42 »
  ```

  `GameScreen` : grille plein écran — `Hud` en haut (60 px), `MapView` dessous, emplacements nommés pour le panneau (gauche), les objectifs (droite) et la barre de calques (bas), remplis par les tâches suivantes. Une boucle `requestAnimationFrame` appelle `clock.advance` (arrêtée si `document.hidden`).
  `Hud` : emblème (lien accueil), « Jour N · HH:MM », `Segmented` des vitesses (libellés accessibles « Pause », « Vitesse normale », « Vitesse ×4 », « Vitesse ×16 »), barre part du train / voiture (`role="meter"`), `StatTile` coût du réseau, solde annuel, voyageurs par jour, CO₂ évité (« — » et infobulle « Demande indisponible » quand `null`), bouton thème.

- [ ] **Step 1: Tests qui échouent** (`hud.test.ts`) : `hudFigures(kpis, null)` → `railShare`, `balance`, `tripsPerDay`, `co2` à `null`, `capex` formaté ; avec `railTripsPerDay 2000`, `marketTripsPerDay 5000` → `railShare 0.4` ; marché nul → `railShare null` ; `formatClock(462) === '07:42'`, `formatClock(0) === '00:00'`, `formatClock(1439) === '23:59'`.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** `hud.ts`, `Hud.svelte`, `GameScreen.svelte` ; `MapPage` rend `GameScreen`.
- [ ] **Step 4: E2E** : nouveau `e2e/game-screen.spec.ts` — sur `/carte`, le bandeau montre « Jour 1 » et « 06:00 », cliquer « Pause » donne `aria-checked="true"` et l'heure ne bouge plus pendant 2 s ; sans demande (fixtures), la tuile Voyageurs affiche « — ». Lancer `pnpm --filter @trains/web e2e` → PASS (adapter `navigation.spec.ts` au nouvel en-tête).
- [ ] **Step 5: Commit** `feat(web): écran de jeu et bandeau`

### Task 7: Panneau à onglets et onglet Construire

**Files:**

- Create: `apps/web/src/game/SidePanel.svelte`, `apps/web/src/game/tabs/BuildTab.svelte`, `apps/web/src/game/shortcuts.ts`
- Modify: `apps/web/src/editor/store.svelte.ts` (outils), `apps/web/src/editor/controller.ts` (clics des nouveaux outils), `apps/web/src/editor/Toolbar.svelte` et `Inspector.svelte` (intégrés dans `BuildTab`, styles refaits), `apps/web/src/map/MapView.svelte` (le gestionnaire clavier part dans `shortcuts.ts`)
- Test: `apps/web/src/editor/editor.test.ts`, `apps/web/src/game/shortcuts.test.ts`
- Modify: `apps/web/e2e/editor.spec.ts`

**Interfaces:**

- Consumes : `Tabs`, `Panel`, `Segmented` (Task 2), `GameSession.tab/openTab/panelOpen` (Task 5).
- Produces :
  - `export type Tool = 'select' | 'draw' | 'line' | 'station' | 'junction' | 'delete';`
  - `EditorStore.placeOnSegment(segmentId: Id, position: Position, kind: 'station' | 'junction'): Id | null` — insère un nœud (`insertNodeOnSegment`), en fait une gare (type `gare`, quais `DEFAULT_PLATFORMS.gare`) si `kind === 'station'`, une seule entrée d'historique « Placer une gare » / « Placer une bifurcation », sélectionne le nœud.
  - `EditorStore.deleteElement(id: Id): void` — supprime le tronçon ou le nœud désigné (même règle que `deleteSelection`), entrée d'historique « Démolir ».
  - `shortcutAction(event: { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; typing: boolean }, ctx: { tool: Tool; drafting: boolean; lineDraftLength: number; hasSelection: boolean }): ShortcutAction | null` avec `type ShortcutAction = { kind: 'tool'; tool: Tool } | { kind: 'tab'; tab: PanelTab } | { kind: 'undo' } | { kind: 'redo' } | { kind: 'finish' } | { kind: 'cancel' } | { kind: 'back' } | { kind: 'delete' } | { kind: 'help' }`.
  - Libellés accessibles des outils : « Voie (1, T) », « Gare (2) », « Bifurcation (3) », « Ligne (L) », « Sélection (S, V) », « Démolir (D) ». Onglets : « Construire », « Lignes », « Gares », « Finances », « Statistiques », « Partie ».

- [ ] **Step 1: Tests qui échouent.** `editor.test.ts` : `placeOnSegment` au milieu d'un tronçon donne 2 tronçons et un nœud gare de type `gare`, `canUndo` vrai, un `undo` rend le réseau d'origine ; `kind 'junction'` → nœud sans `station` ; identifiant de tronçon inconnu → `null` et réseau inchangé ; `deleteElement` sur un tronçon le retire. `shortcuts.test.ts` : `'1'` et `'t'` → outil `draw` ; `'2'` → `station` ; `'3'` → `junction` ; `'d'` → `delete` ; `'v'` et `'s'` → `select` ; `'b'` → `{ kind: 'tab', tab: 'stats' }` ; `'?'` → `help` ; `typing: true` → `null` pour toutes ces touches ; Ctrl+Z → `undo`, Ctrl+Maj+Z et Ctrl+Y → `redo` ; Entrée avec `tool 'line'` → `finish`.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** store, `shortcuts.ts`, clics du contrôleur (`station` / `junction` : `segmentSnap` puis `placeOnSegment` ; `delete` : élément sous le pointeur puis `deleteElement`), `SidePanel` (onglets, bouton replier « Replier le panneau » / « Déplier le panneau ») et `BuildTab` (grille d'outils, réglages de la voie, inspecteur, bouton « Profil en long »). Une action `tab` appelle `session.openTab` (déplie le panneau). Le coût de l'élément sélectionné reste affiché dans l'inspecteur ; les réglages de la voie gardent vitesse, voies, électrification, signalisation et écartement.
- [ ] **Step 4: Lancer** les tests unitaires → PASS ; mettre à jour `editor.spec.ts` aux nouveaux libellés ; ajouter les E2E : taper « 1 » dans le champ Nom d'une gare laisse l'outil inchangé ; panneau replié puis « b » → onglet Statistiques visible ; outil Gare puis clic sur un tronçon → l'inspecteur montre « Gare ». `pnpm --filter @trains/web e2e` → PASS.
- [ ] **Step 5: Commit** `feat(web): panneau à onglets, onglet Construire et outils Gare, Bifurcation, Démolir`

### Task 8: Onglets Lignes et Partie

**Files:**

- Create: `apps/web/src/game/tabs/LinesTab.svelte`, `apps/web/src/game/tabs/GameTab.svelte`, `apps/web/src/game/lines.ts`
- Modify: `apps/web/src/editor/LinesPanel.svelte` (devient la fiche de ligne, appelée par `LinesTab`), `apps/web/src/storage/GamePanel.svelte` (contenu repris par `GameTab`, fichier supprimé ensuite)
- Test: `apps/web/src/game/lines.test.ts`
- Modify: `apps/web/e2e/editor.spec.ts`, `apps/web/e2e/save.spec.ts`

**Interfaces:**

- Consumes : `analyseLine` (`editor/service.ts`), `DemandResult.lines`, `formatMoney`.
- Produces : `lineRows(network: Network, demand: DemandResult | null): { id: Id; code: string; color: string; name: string; headwayLabel: string; tripsPerDay: number | null; resultM: number | null; runnable: boolean }[]` triées par code ; `resultM` = recettes − exploitation (null sans demande) ; `runnable` faux si `analyseLine(...).stops === null`.
  `LinesTab` : bouton « Nouvelle ligne (L) », liste (indice coloré, nom, cadence, voyageurs, résultat, badge « Non circulable »), fiche de la ligne active (schéma des arrêts en SVG, réglages existants — cadence, amplitude, matériel —, temps de parcours, horaire, rames, remplissage avec `ProgressBar`, recettes et coûts de la ligne, lien « Catalogue du matériel » vers `/materiel`). Région accessible « Lignes » et groupe « Réglages de la ligne L1 » conservés.
  `GameTab` : nom, état de sauvegarde, import, export JSON et GeoJSON, « Nouvelle partie » (confirmation `Dialog`).

- [ ] **Step 1: Tests qui échouent** (`lines.test.ts`) : réseau de `kpis.test.ts` → une ligne `runnable: true`, `headwayLabel 'toutes les 60 min'` ; sans demande → `tripsPerDay null`, `resultM null` ; une ligne dont un arrêt n'est pas relié → `runnable false`.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.**
- [ ] **Step 4: Lancer** unitaires et E2E (`editor.spec.ts` création de ligne, `save.spec.ts` import/export dans l'onglet Partie) → PASS. Ajouter l'E2E : carte neuve, onglet Lignes → texte « Aucune ligne pour l'instant ».
- [ ] **Step 5: Commit** `feat(web): onglets Lignes et Partie`

### Task 9: Onglet Gares

**Files:**

- Create: `apps/web/src/game/tabs/StationsTab.svelte`, `apps/web/src/game/stations.ts`
- Test: `apps/web/src/game/stations.test.ts`

**Interfaces:**

- Consumes : `DemandResult.boardings`, `DemandResult.catchments` (`Record<string, Catchment>`), `Network.lines`.
- Produces : `stationRows(network: Network, demand: DemandResult | null, sort: 'boardings' | 'lines' | 'name'): { id: Id; name: string; lineCodes: string[]; boardings: number | null; population: number | null; accessMin: number | null }[]`. `StationsTab` : `DataTable` triable (montées, lignes, nom) et fiche de la gare sélectionnée (bassin en nombre de communes, population rabattue, temps d'accès, lignes, montées). Un clic sur une ligne du tableau sélectionne la gare (`editor.select`) et centre la carte (`MapView` expose `flyTo(position)` via la session : `session.focus(position: Position): void`, ajouté à `GameSession`).

- [ ] **Step 1: Tests qui échouent** : tri par montées décroissantes puis par nom ; tri `'lines'` par nombre de lignes décroissant puis par nom ; gare sans ligne → `lineCodes []` ; sans demande → valeurs `null` et tri `'boardings'` retombe sur le nom ; bifurcations exclues.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** (état vide : « Aucune gare : place une gare avec l'outil Gare (2) »).
- [ ] **Step 4: Lancer** → PASS ; E2E : après création de deux gares, l'onglet Gares en liste deux. **Step 5: Commit** `feat(web): onglet Gares`

### Task 10: Onglets Finances et Statistiques

**Files:**

- Create: `apps/web/src/game/tabs/FinanceTab.svelte`, `apps/web/src/game/tabs/StatsTab.svelte`, `apps/web/src/game/finance.ts`
- Modify: `apps/web/src/demand/Dashboard.svelte` (supprimé une fois son contenu réparti), `apps/web/src/demand/kpis.ts` si un poste manque
- Test: `apps/web/src/game/finance.test.ts`
- Modify: `apps/web/e2e/editor.spec.ts` (test « tableau de bord » → onglet Statistiques, touche B)

**Interfaces:**

- Consumes : `networkKpis`, `networkCost` (`@trains/engine`, détail par poste), `DemandResult.matrix`, `topPairs`, `boardings`, `BarChart`, `StatTile`.
- Produces : `financeRows(kpis: NetworkKpis): { key: 'revenue' | 'operating' | 'maintenance' | 'balance'; amountM: number | null }[]` et `capexBreakdown(network: Network): { key: string; amountM: number }[]` (postes du modèle de coûts, non nuls, décroissants).
  `FinanceTab` : compte annuel, investissement par poste, parc de rames et son prix. `StatsTab` : tuiles (voyageurs/j, voyageurs-km, CO₂, réseau en km), `BarChart` voyageurs par ligne, matrice des temps, 10 premières relations avec part du train, case « Carte de chaleur des montées en gare » (libellé conservé). Région « Tableau de bord » renommée « Statistiques ».

- [ ] **Step 1: Tests qui échouent** : `financeRows` sans demande → `revenue` et `balance` à `null`, `operating` et `maintenance` chiffrés ; `balance = revenue − operating − maintenance` ; `capexBreakdown(EMPTY_NETWORK)` → `[]`, sur le réseau de `kpis.test.ts` la somme des postes égale `networkCost(...).total` à 1e-9 près.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** (états vides explicites).
- [ ] **Step 4: Lancer** → PASS ; E2E : touche B → onglet Statistiques, titre « Infrastructure » remplacé par « Voyageurs », case carte de chaleur cochable. **Step 5: Commit** `feat(web): onglets Finances et Statistiques`

### Task 11: Carte aux couleurs du jeu, bulles de demande et barre de calques

**Files:**

- Modify: `apps/web/src/map/style.ts` (terre `#F3EEE3`, eau `#CFE3E8` en clair ; sombres de Task 1)
- Create: `apps/web/src/map/layers/demand-bubbles.ts`, `apps/web/src/game/layer-chips.ts`, `apps/web/src/game/LayersBar.svelte`
- Modify: `apps/web/src/map/layers/catalog.ts` (calque `demand`, groupe `population`, visible par défaut), `apps/web/src/map/layers/LayersPanel.svelte` (supprimé, remplacé par `LayersBar`), `apps/web/src/editor/controller.ts` (lignes avec liseré clair de 2 px, gares en cercles blancs cerclés d'encre)
- Modify: `apps/web/src/game/session.svelte.ts` (`heat: boolean` déplacé de `MapView` dans la session, partagé par la puce et la case de l'onglet Statistiques)
- Test: `apps/web/src/map/layers/demand-bubbles.test.ts`, `apps/web/src/game/layer-chips.test.ts`, `apps/web/src/map/style.test.ts`
- Modify: `apps/web/e2e/layers.spec.ts`

**Interfaces:**

- Consumes : `DemandResult.zoneShares` (Task 3), table `communes.json` (déjà chargée par `DemandModel` ; exposer `DemandModel.zonesTable: Table | null`).
- Produces : `demandBubbles(table: Table, shares: readonly number[] | null): FeatureCollection<Point, { population: number; share: number }>` (une entité par ligne de la table, `share` 0 si `shares` null) ; couche MapLibre `demand-bubbles` : rayon `interpolate(linear, sqrt(population))` de 2 à 28 px selon le zoom, couleur `interpolate(linear, share, 0, #E4703A, 0.3, #13897F)`, opacité 0,45, sous les couches de l'éditeur. `LAYER_CHIPS: readonly { id: 'demand' | 'real' | 'relief' | 'communes' | 'protected' | 'heat' | 'limits'; overlays: readonly string[] }[]` dans `apps/web/src/game/layer-chips.ts`, lu par `LayersBar` — Demande `['demand']`, Réseau réel `['real-network', 'closed-lines', 'stations']`, Relief `['hillshade', 'contours']`, Communes `['communes', 'urban']`, Zones protégées `['parks']`, Montées en gare (bascule `session.heat`, pas un calque du catalogue), Limites `['departments', 'regions']` ; `rivers` n'a pas de puce et reste toujours visible. Une puce est enfoncée si tous ses calques sont visibles ; la basculer les règle tous. Légende « prend le train / en voiture / taille = habitants ».

- [ ] **Step 1: Tests qui échouent** : chaque identifiant de `catalog.ts` sauf `rivers` apparaît dans exactement une puce de `LAYER_CHIPS` (test `apps/web/src/game/layer-chips.test.ts`) ; `demandBubbles` garde l'ordre et le nombre de lignes, recopie `population`, `share` depuis `shares` ou 0 ; ignore une ligne à coordonnées non numériques ; `style.test.ts` vérifie les couleurs terre et eau du thème clair.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** ; mise à jour de la source à chaque nouveau `demand.result` (`setData`, pas de recréation de couche).
- [ ] **Step 4: Lancer** → PASS ; `layers.spec.ts` adapté aux puces (`aria-pressed`). **Step 5: Commit** `feat(web): bulles de demande et barre de calques`

### Task 12: Trains animés

**Files:**

- Create: `apps/web/src/game/trains.ts`
- Modify: `apps/web/src/editor/controller.ts` (`setTrains`), `apps/web/src/game/GameScreen.svelte` (boucle)
- Test: `apps/web/src/game/trains.test.ts`

**Interfaces:**

- Consumes : `trainsAt`, `TrainService` (Task 4), `analyseLine` (horaire, itinéraire), `smoothedPath`, `GameClock.minuteOfDay`.
- Produces : `trainServices(network: Network): TrainService[]` (lignes circulables seulement ; `stopDistancesM` cumulées le long des tronçons lissés de l'itinéraire) ; `trainFeatures(network: Network, services: readonly TrainService[], positions: readonly TrainPosition[]): FeatureCollection<Point, { lineId: string; color: string; bearing: number }>` ; `EditorController.setTrains(data: FeatureCollection): void` (source `editor-trains`, symbole rectangle sombre avec pastille à la couleur de la ligne, orienté par `bearing`).
  Rythme : recalcul au plus toutes les 100 ms de temps réel, rien en pause ni onglet masqué ; `trainServices` recalculé seulement quand `editor.network` change.

- [ ] **Step 1: Tests qui échouent** : réseau à une ligne circulable de deux gares → un service, `stopDistancesM[0] === 0`, dernière valeur égale à la longueur lissée ; ligne non circulable → aucun service ; `trainFeatures` place un train à mi-distance au milieu géographique du tronçon droit (à 1 m près) avec la couleur de la ligne.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.**
- [ ] **Step 4: Lancer** → PASS ; vérification manuelle : `pnpm dev`, une ligne créée, trains visibles qui avancent à ×16, immobiles en pause ; avec l'émulation `reduced-motion` de Playwright, l'E2E vérifie que la source `editor-trains` reste identique sur 1 s. **Step 5: Commit** `feat(web): trains animés selon l'horaire`

### Task 13: Objectifs et tutoriel

**Files:**

- Create: `apps/web/src/game/tutorial.ts`, `apps/web/src/game/Goals.svelte`
- Test: `apps/web/src/game/tutorial.test.ts`

**Interfaces:**

- Consumes : `Network`, `DemandResult`, `GameSession.tab`.
- Produces : `TUTORIAL_STEPS: readonly { id: 'track5km' | 'twoStations' | 'firstLine' | 'headway' | 'trips1000' | 'openStats'; label: MessageKey; target?: number; progress: (ctx: TutorialContext) => number }[]` avec `TutorialContext = { network: Network; demand: DemandResult | null; visitedTabs: ReadonlySet<PanelTab> }` ; `progress` renvoie la valeur courante (km de voie, gares, lignes, ligne de cadence ≤ 30 min, voyageurs/j, onglet visité 0/1). Étape faite si `progress ≥ target` (target 5, 2, 1, 1, 1000, 1). `Goals.svelte` : liste avec cases, progression « 1,2 / 5 km », bouton « Masquer les objectifs » ; étapes faites et masquage persistés dans `localStorage` (clé `rdf.tutorial.v1`), une étape faite le reste.

- [ ] **Step 1: Tests qui échouent** : réseau vide → toutes les progressions à 0 ; deux gares et un tronçon de 6 km → `track5km` et `twoStations` faites ; ligne de cadence 60 → `headway` non faite, cadence 30 → faite ; demande `null` → `trips1000` à 0.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.**
- [ ] **Step 4: Lancer** → PASS ; E2E : carte neuve → « Objectifs » visible avec 0 / 6 ; « Masquer les objectifs » puis rechargement → toujours masqué. **Step 5: Commit** `feat(web): objectifs et tutoriel`

### Task 14: Accueil, profil en long, matériel et aide des raccourcis

**Files:**

- Modify: `apps/web/src/pages/Landing.svelte`, `apps/web/src/i18n/fr.ts` (`landing.*` réécrit, `status` supprimé)
- Modify: `apps/web/src/editor/ProfileDrawer.svelte`, `apps/web/src/pages/RollingStockPage.svelte` (restylage aux jetons, contenu inchangé)
- Create: `apps/web/src/game/ShortcutsHelp.svelte` (`Dialog` ouvert par « ? »)
- Modify: `apps/web/e2e/navigation.spec.ts`

**Interfaces:**

- Consumes : `GameStorage.load(): Promise<SaveFile | null>` (`storage/projects.ts`), `Button`, `Dialog`.
- Produces : accueil conforme à la maquette 1 : en-tête (emblème, « Classement » et profil masqués dans ce lot), titre « Bâtis le rail de demain. », carte « Carrière » désactivée avec badge « Bientôt », carte « Mode libre » → `/carte`, encart « Reprendre » si `load()` renvoie une partie (nom + date `savedAt` au format `fr-FR`), emblème hexagonal SVG, pied de page des attributions.

- [ ] **Step 1: E2E qui échouent** (`navigation.spec.ts`) : `/` montre le titre « Bâtis le rail de demain. », le bouton « Carrière » est désactivé, « Ouvrir la carte » mène à `/carte` ; après un tracé sur `/carte` et retour à `/`, l'encart « Reprendre » nomme la partie ; sur `/carte`, « ? » ouvre la boîte « Raccourcis clavier », Échap la ferme.
- [ ] **Step 2: Lancer** `pnpm --filter @trains/web e2e -- navigation` → FAIL. **Step 3: Implémenter.**
- [ ] **Step 4: Lancer** → PASS. **Step 5: Commit** `feat(web): accueil, profil en long, matériel et aide des raccourcis`

### Task 15: Petits écrans et accessibilité

**Files:**

- Modify: `apps/web/src/game/GameScreen.svelte`, `SidePanel.svelte`, `Goals.svelte`, `Hud.svelte` (points de rupture 1280 et 768 px)
- Modify: `apps/web/package.json` (dev : `@axe-core/playwright`)
- Create: `apps/web/e2e/a11y.spec.ts`, `apps/web/e2e/responsive.spec.ts`
- Modify: `docs/DECISIONS.md` (ADR-033 — Contrôles d'accessibilité automatiques)

**Interfaces:**

- Produces : de 768 à 1279 px, panneau et objectifs en volets superposés fermés par défaut (boutons « Ouvrir le panneau », « Objectifs ») ; sous 768 px, outils de tracé masqués (`BuildTab` affiche « Le tracé se fait sur un écran plus large »), panneau en tiroir bas, bandeau réduit à l'heure, la vitesse et la part du train.

- [ ] **Step 1: E2E qui échouent** : `a11y.spec.ts` — `AxeBuilder` sur `/` et `/carte` (thèmes clair et sombre), zéro violation de niveau `serious` ou `critical` ; `responsive.spec.ts` — à 1024 × 768 le panneau est fermé et s'ouvre ; à 390 × 844, le bouton « Voie (1, T) » est absent et la carte visible.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** (corriger aussi les contrastes signalés par axe).
- [ ] **Step 4: Lancer** `pnpm --filter @trains/web e2e` → PASS. **Step 5: ADR-033** puis **Commit** `feat(web): petits écrans et contrôles d'accessibilité`

### Task 16: Version 0.5.0

**Files:**

- Modify: `package.json` (racine, `"version": "0.5.0"`), `CHANGELOG.md` (section `[0.5.0]`), `README.md` (capture d'écran retirée ou mise à jour, description de l'écran de jeu)

- [ ] **Step 1:** Rédiger `[0.5.0]` (Ajouté / Modifié / Supprimé) à partir des commits des Tasks 1 à 15 ; la liste de contrôle du §6 du design y est cochée fonction par fonction.
- [ ] **Step 2:** `pnpm check` et `pnpm --filter @trains/web e2e` → vert.
- [ ] **Step 3: Commit** `chore(release): version 0.5.0`
