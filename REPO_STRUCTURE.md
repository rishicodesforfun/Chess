# Repository Structure & Project Status

> **Project:** `chess-engine` (`v0.1.0`)  
> **License:** GNU General Public License v3.0 or later (`GPL-3.0-or-later`)  
> **Active Stack:** React 19 + TypeScript 5.9 + Vite 7 + Chessground 10.5 + chess.js 1.4  
> **Current Branch:** `main` (commit `59babead`, clean working tree)

---

## 1. Project Completion Status

### Overall Status: **Early Foundation / Playable Local UI Shell (~15–20% toward a full Chess Engine app)**

The repository is currently a **fresh restart**. In git history (`6b863c6`), a previous C++/ONNX/PyTorch AlphaZero engine implementation was removed to start fresh. The current codebase (`b1489e1` / `59babead`) implements **only the first frontend milestone**: a playable local two-player chessboard in the browser with legal move validation and move history.

### What Is Implemented
- **Frontend Build & Tooling**: Vite + React + TypeScript strict configuration (`tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`).
- **Interactive Board UI**: Chessground board (`src/ChessBoard.tsx`) with `brown` board squares, `cburnett` SVG pieces, board coordinates, and board flipping.
- **Rules & State Management**: `chess.js` integration (`src/App.tsx`) handling FEN state, move legality validation, check, checkmate, and draw detection.
- **Game Controls & Styling**: Dark-themed responsive layout (`src/styles.css`) featuring status header, SAN move list, `New game`, and `Flip board` controls.

### What Is Missing / Incomplete
- **Chess Engine / AI Opponent**: No search, evaluation, WebAssembly/worker engine, or UCI/backend API integration exists yet. Both sides are controlled locally (`"Local game"`).
- **Legal Destination Hints & Turn Locking**: `ChessBoard.tsx` sets `showDests: true` and `color: 'both'`, but does not pass `movable.dests`, `turnColor`, or `check` state to Chessground. Illegal moves are only rejected *after* drop via `onMove` snapback rather than pre-computing legal target highlights.
- **Promotion UI**: `src/App.tsx` hardcodes pawn promotion to Queen (`promotion: 'q'`); underpromotion (`r`, `b`, `n`) is not exposed in the UI.
- **Board Lifecycle Optimization**: `ChessBoard.tsx` destroys and recreates the Chessground instance on every `fen`/`orientation` change rather than calling `boardApi.current.set(...)`, losing move animations and last-move highlights.
- **Clocks & Analysis Features**: Player labels display static `∞` clocks; there is no time control, undo/takeback, move-list navigation, FEN/PGN import/export, or engine evaluation bar.
- **Testing & Linting**: `package.json` defines `dev`, `build`, and `preview` scripts only — no unit tests, E2E tests, or linter configuration exist.
- **Local Environment**: `node_modules/` is not yet installed in the workspace (`npm install` must be run before `npm run dev` or `npm run build`).

---

## 2. Directory Tree

```text
Chess/
├── .git/                     # Git repository metadata & history (not tracked)
├── .gitignore                # Ignores node_modules, dist, and *.tsbuildinfo
├── index.html                # HTML entry point mounting #root and loading /src/main.tsx
├── LICENSE                   # GPL-3.0-or-later license notice
├── package.json              # Project manifest, scripts, and npm dependencies
├── package-lock.json         # Locked dependency tree (npm lockfile)
├── README.md                 # Minimal project overview and local run instructions
├── tsconfig.json             # Root TypeScript project references config
├── tsconfig.app.json         # TypeScript compiler options for browser app (src/)
├── tsconfig.node.json        # TypeScript compiler options for Node tooling (vite.config.ts)
├── vite.config.ts            # Vite bundler configuration with React plugin
└── src/
    ├── main.tsx              # React DOM entry point (renders <App /> in StrictMode)
    ├── App.tsx               # Top-level game state, chess.js rules, and UI layout
    ├── ChessBoard.tsx        # Imperative Chessground wrapper React component
    └── styles.css            # Global theme, responsive grid layout, and component styles
```

---

## 3. Complete File-by-File Breakdown

### Root Configuration & Metadata

| File | Purpose | Key Details |
| :--- | :--- | :--- |
| [`.gitignore`](file:///c:/Users/rishi/Chess/.gitignore) | Git ignore rules | Excludes `node_modules`, `dist`, and `*.tsbuildinfo`. |
| [`LICENSE`](file:///c:/Users/rishi/Chess/LICENSE) | Software license | GNU General Public License v3.0 or later (required by `@lichess-org/chessground`). |
| [`README.md`](file:///c:/Users/rishi/Chess/README.md) | Documentation | Brief description, `npm install` / `npm run dev` quickstart, and GPL-3.0 licensing note. |
| [`index.html`](file:///c:/Users/rishi/Chess/index.html) | SPA entry HTML | Sets `<meta name="theme-color" content="#161512" />`, `<title>Chess Engine</title>`, `#root` container, and module script `/src/main.tsx`. |
| [`package.json`](file:///c:/Users/rishi/Chess/package.json) | NPM manifest | Name `chess-engine` (`0.1.0`, ESM `"type": "module"`). Scripts: `dev` (`vite`), `build` (`tsc -b && vite build`), `preview` (`vite preview`). |
| [`package-lock.json`](file:///c:/Users/rishi/Chess/package-lock.json) | Dependency lockfile | Locks exact transitive versions for React, Vite, TypeScript, Chessground, and chess.js. |
| [`vite.config.ts`](file:///c:/Users/rishi/Chess/vite.config.ts) | Vite config | Registers `@vitejs/plugin-react` with default build/dev settings. |
| [`tsconfig.json`](file:///c:/Users/rishi/Chess/tsconfig.json) | Root TS config | Empty `"files": []`; delegates via `"references"` to `tsconfig.app.json` and `tsconfig.node.json`. |
| [`tsconfig.app.json`](file:///c:/Users/rishi/Chess/tsconfig.app.json) | App TS config | Targets `ES2022` with `DOM`/`DOM.Iterable`, `jsx: "react-jsx"`, `strict: true`, `verbatimModuleSyntax: true`, `noEmit: true`, scoped to `src/`. |
| [`tsconfig.node.json`](file:///c:/Users/rishi/Chess/tsconfig.node.json) | Node TS config | Targets `ES2023`, `strict: true`, `allowImportingTsExtensions: true`, `noEmit: true`, scoped to `vite.config.ts`. |

---

### Application Source (`src/`)

#### [`src/main.tsx`](file:///c:/Users/rishi/Chess/src/main.tsx) (10 lines)
- Imports `StrictMode`, `createRoot`, `./styles.css`, and `{ App }` from `./App`.
- Mounts `<App />` inside `<StrictMode>` onto `document.getElementById('root')!`.

#### [`src/App.tsx`](file:///c:/Users/rishi/Chess/src/App.tsx) (75 lines)
- **State**:
  - `fen`: Current board position initialized via `new Chess().fen()`.
  - `orientation`: `'white' | 'black'` board perspective (default `'white'`).
  - `moves`: `string[]` storing Standard Algebraic Notation (SAN) moves played.
- **Derived State**:
  - `game`: Memoized `new Chess(fen)` instance.
  - `status`: Displays `"Checkmate — White/Black wins"`, `"Draw"`, or `"White/Black to move"` (suffixed with `" — check"` when `game.inCheck()` is true).
- **Handlers**:
  - `makeMove(from, to)`: Clones position from `fen`, attempts `next.move({ from, to, promotion: 'q' })`, updates `fen` and `moves`, and returns `true` on legal move or `false` on catch.
  - `resetGame()`: Restores `initialFen` and clears `moves`.
- **UI Structure**:
  - `.topbar`: Brand wordmark (`chessengine`) and `"Local game"` mode badge.
  - `.game-layout`: Two-column layout pairing `.board-column` (Black player bar with `∞`, `<ChessBoard />`, White player bar with `∞`) with `.game-panel` (status heading, flip icon button `↻`, two-column `.move-list`, and `New game` / `Flip board` action buttons).

#### [`src/ChessBoard.tsx`](file:///c:/Users/rishi/Chess/src/ChessBoard.tsx) (42 lines)
- **Props (`ChessBoardProps`)**:
  - `fen: string`
  - `orientation: 'white' | 'black'`
  - `onMove: (from: string, to: string) => boolean`
- **Assets Imported**:
  - `@lichess-org/chessground/assets/chessground.base.css`
  - `@lichess-org/chessground/assets/chessground.brown.css`
  - `@lichess-org/chessground/assets/chessground.cburnett.css`
- **Behavior**:
  - Holds `boardElement` (`HTMLDivElement` ref) and `boardApi` (Chessground `Api` ref).
  - Inside `useEffect([fen, orientation, onMove])`, destroys any existing instance and mounts `Chessground(boardElement.current, { ... })` with `coordinates: true`, `movable: { free: false, color: 'both', showDests: true }`, and an `after` event callback that calls `onMove(from, to)` and resets `{ fen }` if `false`.

#### [`src/styles.css`](file:///c:/Users/rishi/Chess/src/styles.css) (43 lines)
- **Typography & Theme**: Loads `DM Mono` and `Outfit` from Google Fonts; dark charcoal surface (`#171613`), warm panel background (`#24211d`), cream text (`#eee9df`), and gold accent (`#c99f57`).
- **Layout**: `.game-layout` uses CSS Grid (`minmax(280px, 720px) minmax(290px, 360px)`) with a `1:1` aspect-ratio `.chessboard` and scrollable two-column `.move-list`.
- **Responsiveness**: Collapses to a single column below `850px` viewport width.

---

## 4. Runtime Dependencies & Data Flow

```text
index.html
  └── src/main.tsx (loads styles.css)
        └── src/App.tsx (holds fen, orientation, moves; validates via chess.js)
              └── src/ChessBoard.tsx (renders @lichess-org/chessground)
                    └── user drops piece -> movable.events.after(from, to)
                          └── App.makeMove(from, to)
                                ├── valid: updates fen & moves -> re-renders board & status
                                └── invalid: returns false -> Chessground snaps piece back to fen
```

### Dependencies (`package.json`)
- **Runtime**:
  - `react` (`^19.1.1`) & `react-dom` (`^19.1.1`) — UI framework
  - `@lichess-org/chessground` (`^10.5.0`) — interactive chessboard UI
  - `chess.js` (`^1.4.0`) — chess rules, FEN parsing, SAN generation, and move validation
- **Development**:
  - `vite` (`^7.1.3`) & `@vitejs/plugin-react` (`^5.0.2`) — dev server & bundler
  - `typescript` (`^5.9.2`), `@types/react` (`^19.1.10`), `@types/react-dom` (`^19.1.7`) — static type checking

---

## 5. Git History Summary

1. `a9d91d9` → `064bb4a` *(May 2026)*: Initial C++ core, MCTS, ONNX evaluator, and Python PyTorch AlphaZero training pipeline.
2. `6b863c6` *(Sep 2026)*: *"Remove old code, starting fresh for chess engine project"* — removed all 39 legacy C++/Python/ONNX files.
3. `b1489e1` *(Nov 2026)*: *"Create playable Chessground interface"* — scaffolded the current React + Vite + TypeScript + Chessground + chess.js app.
4. `59babead` *(Nov 2026)*: *"Merge existing main history"* — current `HEAD` on `main`.
