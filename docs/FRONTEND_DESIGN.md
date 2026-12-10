# Frontend Design Specification (`docs/FRONTEND_DESIGN.md`)

> The presentation sections below describe the earlier frontend. The approved visual direction is now [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md); implementation, screenshots and remaining limits are recorded in [FRONTEND_VERIFICATION.md](FRONTEND_VERIFICATION.md). Existing state and API contracts remain reference material.

> Product: **Play Yourself** — local-first chess clone & self-analysis app (see [`PLAN.md`](../PLAN.md)).  
> Scope: Frontend only (`src/`). `/backend` is not touched.

---

## 1. Sitemap & Routes (Lazy-Loaded)

| Route | Screen | Purpose |
| :--- | :--- | :--- |
| `/` | Onboarding | 3-line pitch, username input, site picker (Lichess active, Chess.com disabled "coming soon"), validation, launch clone or jump to Play. |
| `/progress` | Import & Training Progress | 4-step pipeline stepper (`Fetching games`, `Analysing`, `Training your clone`, `Ready`), live percent bar, cancel/retry, rotating fun-facts panel. |
| `/play` | Play | Hero Chessground board, legal dests, last-move/check highlights, promotion picker, clickable move list + keyboard shortcuts (`F`, `N`, arrows, `?`), captured pieces & material diff, player cards, rating-band/style & version selector, resign, offer draw, new game, sound toggle, game-over dialog with "Review this game". |
| `/versions` | Clone Versions | Version picker (`v1`, `v2`…), "Play your past self", comparison view (accuracy per version, opening shifts, blunder rate), "Update your clone" CTA when `>= 100` new games exist. |
| `/stats` | Stats & Patterns | Sortable losing openings table (colour filter, min games, loss rate vs overall), accessible losses breakdown chart + text table, repeated-blunders view with "early signal" badges and clickable mini-board examples. |
| `/review` | Game Review | Layout for board + move list, vertical evaluation bar, move quality markers, and evaluation graph across the game. |
| `/settings` | Settings | Theme (`system` / `dark` / `light`), board theme, piece set, sound, move confirmation, coordinates, animation speed, reduced motion, data management (clear cache, delete clone, export/import clone JSON). |
| `/about` | About & Licence | GPL-3.0 notice, credits (`chessground`, `chess.js`, `Maia`, `Stockfish`), local-privacy statement. |
| `*` | Not Found (404) | Friendly 404 recovery page linking back to `/` and `/play`. |

---

## 2. Design Tokens (`src/styles/tokens.css`)

- **Theme Modes:** Dark-first (`[data-theme="dark"]`, default) and Light (`[data-theme="light"]`), respecting `prefers-color-scheme` when set to `system`.
- **Accent & Neutral Scale:** Warm neutral charcoal/stone grey scale + single muted amber/gold accent (`--accent: #c99f57` dark / `#9a6d1f` light) with semantic status tokens (`--status-success`, `--status-warning`, `--status-danger`, `--status-info`).
- **Typography:** `--font-sans: 'Inter', system-ui, -apple-system, sans-serif`, `--font-mono: 'JetBrains Mono', ui-monospace, monospace`, `font-variant-numeric: tabular-nums` for ratings, percentages, counts, and move numbers; type scale `--text-xs` through `--text-2xl`.
- **Spacing Scale:** `--space-1` (`4px`) through `--space-12` (`48px`).
- **Radii:** `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-pill` (`9999px`).
- **Shadows:** `--shadow-sm`, `--shadow-md`, `--shadow-lg`.
- **Motion:** `--duration-fast` (`120ms`), `--duration-normal` (`200ms`), `--ease-standard`, overridden to `0ms` under `prefers-reduced-motion: reduce` or user "Reduced motion" setting.
- **Z-Index Layers:** `--z-base` (`1`), `--z-board-overlay` (`20`), `--z-sticky` (`30`), `--z-nav` (`40`), `--z-modal` (`50`), `--z-toast` (`60`).

---

## 3. Component & Folder Architecture

```text
src/
├── main.tsx
├── App.tsx                       # ErrorBoundary + Providers + Lazy Router
├── styles/
│   ├── tokens.css                # All design tokens (dark + light + reduced-motion)
│   └── global.css                # Reset, focus rings, layout primitives, sr-only
├── types/
│   ├── api.ts                    # Shared backend JSON contracts (PLAN.md)
│   ├── chess.ts                  # Game, MoveRecord, Color, GameResult, Settings
│   └── index.ts
├── api/
│   ├── client.ts                 # Typed fetch wrapper (VITE_API_URL, timeout, error map)
│   ├── mocks.ts                  # Labeled demo fixtures (VITE_USE_MOCKS=true)
│   └── client.test.ts
├── state/
│   ├── SettingsContext.tsx       # Persisted preferences (localStorage w/ try/catch)
│   ├── ToastContext.tsx          # Non-blocking toast queue
│   └── ActiveUserContext.tsx     # Active username, selected clone version, mock flag
├── components/
│   ├── AppShell.tsx              # Header, active user badge, demo badge, mobile bottom nav
│   ├── ConfirmDialog.tsx         # Accessible confirmation modal for destructive actions
│   ├── ErrorBoundary.tsx         # Friendly crash fallback
│   ├── Icon.tsx                  # Single unified SVG icon set
│   ├── MiniBoard.tsx             # Read-only Chessground preview for blunder examples
│   └── ToastViewport.tsx         # Polite live-region toast stack
├── features/
│   ├── onboarding/
│   │   ├── OnboardingPage.tsx
│   │   └── validation.ts         # Pure username/site validation + unit tests
│   ├── progress/
│   │   └── ProgressPage.tsx
│   ├── play/
│   │   ├── PlayPage.tsx
│   │   ├── PlayBoard.tsx         # Chessground wrapper (created once, updated via set())
│   │   ├── MoveList.tsx          # Clickable move pairs + nav toolbar
│   │   ├── PlayerCard.tsx        # Player/clone info + captured pieces + material diff
│   │   ├── PromotionDialog.tsx   # Accessible q/r/b/n promotion picker
│   │   ├── GameOverDialog.tsx    # Result summary + "Review this game" + New game
│   │   ├── ShortcutsDialog.tsx   # Keyboard shortcuts help modal (?)
│   │   ├── gameLogic.ts          # Pure chess.js helpers, material diff, game-over
│   │   ├── sound.ts              # Web Audio move/capture/check synthesis
│   │   └── gameLogic.test.ts
│   ├── versions/
│   │   └── VersionsPage.tsx
│   ├── stats/
│   │   ├── StatsPage.tsx
│   │   ├── OpeningsTable.tsx     # Sortable, colour-filtered, min-games filtered
│   │   └── LossesChart.tsx       # Accessible SVG bar/stacked breakdown + text table
│   ├── review/
│   │   └── ReviewPage.tsx        # Layout: board, eval bar, move markers, eval graph
│   ├── settings/
│   │   └── SettingsPage.tsx
│   └── about/
│       └── AboutPage.tsx
└── pages/
    └── NotFoundPage.tsx
```

---

## 4. State Ownership by Screen

- **Global (`SettingsContext`, `ActiveUserContext`, `ToastContext`):**
  - `SettingsContext`: `theme` (`system | dark | light`), `boardTheme` (`brown | green | blue | ic`), `pieceSet` (`cburnett | merida | alpha`), `soundEnabled`, `confirmMoves`, `showCoordinates`, `animationSpeed` (`fast | normal | off`), `reducedMotion`. Persisted in `localStorage`.
  - `ActiveUserContext`: `username`, `selectedVersion`, `isMockMode` (`VITE_USE_MOCKS === 'true'`).
  - `ToastContext`: `toasts[]`, `pushToast()`, `dismissToast()`.
- **Onboarding (`/`):** `usernameInput`, `site` (`lichess` | disabled `chesscom`), `validationError`, `isSubmitting`, `submitError`.
- **Progress (`/progress`):** `jobStatus` (`stage`, `percent`, `error`, `facts[]`), `factIndex`, polling interval / cancel flag.
- **Play (`/play`):** `mode` (`local | clone`), `playerColor`, `orientation`, `moves: MoveRecord[]`, `viewPly: number | null`, `resignedBy`, `drawStatus`, `pendingPromotion`, `pendingConfirmMove`, `ratingBand`, `cloneVersion`, `apiError`, `isShortcutsOpen`, `showGameOverDialog`, `srAnnouncement`.
- **Versions (`/versions`):** `versions[]`, `newGamesCount`, `loading`, `error`, `selectedCompareIds`.
- **Stats (`/stats`):** `statsData`, `colourFilter`, `minGames`, `sortBy`, `sortDir`, `activeExamplePosition` (for mini-board modal/drawer), `loading`, `error`.
- **Review (`/review`):** `activePly`, `moves` (empty or passed via route state from Play's "Review this game").
- **Settings (`/settings`):** reads/updates `SettingsContext`, plus `pendingDestructiveAction` (`clear_cache | delete_clone`), `importError`, and `busyAction`.
