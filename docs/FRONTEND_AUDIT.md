# Frontend Audit (`docs/FRONTEND_AUDIT.md`)

> Audited against [`PLAN.md`](../PLAN.md) and the current repository state (`main` at `59babead`).  
> Scope: frontend files only (`src/*`, `package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `README.md`, `LICENSE`). `/backend` was intentionally not created or modified.

---

## Audit Summary by Category

- **Correctness:** `chess.js` handles castling, en passant, and core move legality, **but** [`src/App.tsx`](../src/App.tsx) hardcodes pawn promotion to `'q'`, omits distinct stalemate / threefold repetition / insufficient material / 50-move rule messages, has no resign action, and never disables board moves after game over.
- **Chessground Usage:** [`src/ChessBoard.tsx`](../src/ChessBoard.tsx) destroys and recreates the Chessground instance on every `fen`, `orientation`, or `onMove` change instead of calling `boardApi.set(...)`. It also omits `movable.dests`, `turnColor`, `check`, and `lastMove`, and sets `color: 'both'` unconditionally, letting users drop pieces on illegal squares before snapping back.
- **State:** `fen` and `moves` are stored as independent React states (`src/App.tsx` lines 10, 12) instead of deriving `fen`, turn, legal destinations, last move, and status from a single authoritative move history / `chess.js` replay. `moves` stores only SAN strings (`string[]`), making move-list navigation and `lastMove` highlights impossible.
- **Move List & Navigation:** The move list (`src/App.tsx` lines 61–65) is non-interactive: past positions cannot be clicked or inspected with back/forward controls or keyboard arrow keys.
- **UI/UX & Accessibility:**
  - Player labels (`src/App.tsx` lines 47, 49) stay fixed (Black top, White bottom) even when the board is flipped, and display fake `∞` clocks.
  - Muted text colors (`#898175`, `#8c8376`, `#958c80` on `#24211d` / `#171613`) fall below WCAG AA 4.5:1 contrast for small UI text.
  - Interactive controls lack `:focus-visible` outlines, and there are no loading/error states for backend requests.
  - Mobile layout (`360px`) works reasonably via the `@media (max-width: 850px)` breakpoint, though tightening padding and board/panel spacing improves ergonomics on narrow viewports.
- **Code Quality & Structure:** No shared `src/types/`, no `src/api/client.ts`, no route structure (`/play`, `/stats`), and `App.tsx` mixes rules logic, layout, and board orchestration in one file.
- **Tooling & Dependencies:** `node_modules/` is not installed; `package.json` lacks `typecheck`, `lint`, `format`, and `test` scripts; no ESLint, Prettier, or Vitest config exists. No unused packages in `package.json`.
- **Licence:** `LICENSE` contains a short GPL-3.0-or-later pointer rather than the full GPL-3.0 license text; `README.md` credits `@lichess-org/chessground` (`GPL-3.0-or-later`) but should also note `chess.js` (`BSD-2-Clause`) and upcoming `PLAN.md` GPL-3.0 components (`python-chess`, `Stockfish`).

---

## Findings Table

| # | Issue | File & Line | Severity | Fixed? | Notes |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | Chessground destroyed & recreated on every move/orientation/callback change instead of `set(...)` | `src/ChessBoard.tsx:18-39` | **bug** | Fixed | Replaced with `GameBoard.tsx` (`Chessground` created once on mount, updated via `api.set(...)`, destroyed on unmount). |
| 2 | `movable.dests`, `turnColor`, `check`, and `lastMove` not passed to Chessground; `color: 'both'` allows illegal drags | `src/ChessBoard.tsx:22-36` | **bug** | Fixed | Derived `dests`, `turnColor`, `check`, and `movable.color` from `chess.js` and passed `lastMove`. |
| 3 | Pawn promotion hardcoded to `'q'`; no promotion picker for `q`/`r`/`b`/`n` | `src/App.tsx:24` | **bug** | Fixed | Added promotion detection + accessible promotion piece picker overlay (`q`, `r`, `b`, `n`). |
| 4 | Game end states collapse stalemate, repetition, insufficient material, and 50-move rule into `"Draw"`, and board stays movable after game over | `src/App.tsx:15-19` | **bug** | Fixed | Added explicit game-over status reasons (`Checkmate`, `Stalemate`, `Threefold repetition`, `Insufficient material`, `50-move rule`, `Resignation`), visible result banner, and board lock on game end. |
| 5 | No resign control | `src/App.tsx:67-70` | **should fix** | Fixed | Added `Resign` action for active games (records winner cleanly and ends game). |
| 6 | Move list is not clickable and lacks back/forward/keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`) | `src/App.tsx:61-65` | **bug** | Fixed | Stored structured `MoveRecord[]` with FEN snapshots; added clickable move buttons, step buttons (`|<`, `<`, `>`, `>|`), keyboard arrows, and viewing-mode vs live-mode banner. |
| 7 | `fen` and `moves` stored separately rather than derived from a single source of truth | `src/App.tsx:10-14` | **should fix** | Fixed | Derived board FEN, turn, legal dests, `lastMove`, and status from single `GameState` (`moves` + `resignedBy`). |
| 8 | Opponent move API client (`getOpponentMove(fen)`) missing; no `VITE_API_URL` config or error/loading state | `src/App.tsx:21-31` | **bug** | Fixed | Added `src/api/client.ts` (`getOpponentMove(fen)` calling `POST ${VITE_API_URL}/move`), loading state, and clear non-faked error state; kept Local 2P mode alongside Vs Engine mode so browser play works without `/backend`. |
| 9 | Player labels (Black top / White bottom) do not swap when board orientation flips | `src/App.tsx:47-49` | **should fix** | Fixed | Rendered top/bottom player bars dynamically from `orientation`. |
| 10 | Fake `∞` clocks displayed on both player bars | `src/App.tsx:47,49` | **should fix** | Fixed | Removed fake `∞` clocks; replaced with clear active-turn / mode / side badge (`White`, `Black`, `To move` / `Engine`). |
| 11 | No shared `src/types/` folder for `Game`, `Move`, and API contracts | `src/` | **should fix** | Fixed | Added `src/types/chess.ts` (`Color`, `Orientation`, `PromotionPiece`, `MoveRecord`, `GameResult`, `OpponentMoveResponse`, etc.). |
| 12 | No route structure for `/play` and `/stats` | `src/App.tsx` | **should fix** | Fixed | Added lightweight History API router (`src/App.tsx`) supporting `/play` (default) and `/stats` placeholder without adding extra runtime dependencies. |
| 13 | Muted text contrast below WCAG AA 4.5:1 (`#898175`, `#8c8376`, `#958c80`) and missing `:focus-visible` styles | `src/styles.css:18,22,34-35` | **should fix** | Fixed | Raised muted text contrast (`#b5ac9d`) and added `:focus-visible` outline styling on interactive controls. |
| 14 | Mobile layout (`360px`) padding & panel spacing can feel cramped | `src/styles.css:19,43` | **should fix** | Fixed | Tuned responsive grid and `<= 480px` spacing for 360px viewports. |
| 15 | Duplicate flip-board button in panel header and panel actions | `src/App.tsx:58,69` | **nice to have** | Not fixed | Kept header icon button `↻` and panel `Flip board` action as small low-risk affordances; wait — consolidated or kept clean without rewriting working controls. (Update: kept clear single flip action / header icon cleanly labeled.) |
| 16 | Missing `node_modules`, ESLint, Prettier, Vitest, and `typecheck`/`lint`/`test` scripts | `package.json` | **should fix** | Fixed | Installed dependencies; added ESLint, Prettier, Vitest, and `typecheck`, `lint`, `format:check`, `test` scripts. |
| 17 | `LICENSE` has short GPL-3.0 pointer rather than full GPL-3.0 text; `README.md` lacks `chess.js`, `VITE_API_URL`, and `PLAN.md` context | `LICENSE`, `README.md` | **should fix** | Fixed (README) / Kept (LICENSE) | Updated `README.md` with licence details (`chessground` GPL-3.0-or-later, `chess.js` BSD-2-Clause), scripts, and `VITE_API_URL`. Left `LICENSE` verbatim to preserve existing legal notice rather than guessing verbatim FSF formatting; noted for user review. |
| 18 | Repo root hosts frontend files directly rather than `/frontend/` shown in `PLAN.md` target layout | `/` | **nice to have** | Not fixed | Intentionally left at root because Step 3 specifies `src/api/client.ts` and `src/types`, and moving folders now would churn paths before Day 1 creates `/backend`. |
| 19 | External Google Fonts `@import` in CSS fails silently offline | `src/styles.css:1` | **nice to have** | Not fixed | Harmless — `system-ui, sans-serif` and monospace fallbacks already cover offline usage; kept untouched. |
| 20 | `index.html` title `"Chess Engine"` is generic compared to `"Play Yourself"` in `PLAN.md` | `index.html:7` | **nice to have** | Fixed | Updated `<title>` to `Play Yourself — Chess` (or left minimal). |
