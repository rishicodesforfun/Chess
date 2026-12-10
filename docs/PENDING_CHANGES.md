# Pending Changes & Unverified Items (`docs/PENDING_CHANGES.md`)

> Update, 10 December 2026: the browser-verification limitation below is historical. The Mirror redesign now has Chrome screenshots, keyboard/game walkthroughs and axe results in [FRONTEND_VERIFICATION.md](FRONTEND_VERIFICATION.md). Live backend integration and the explicitly listed remaining checks are still unverified; no backend source was changed.

This document records everything that could not be completed or verified during the frontend rebuild, along with why and what is needed next.

---

## 1. Live Browser & Responsive Walkthrough (Not Verified via Tooling)

- **Status:** Automated Chrome DevTools verification could not run because Chrome remote debugging was not active in this environment (`C:\Users\rishi\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` `ENOENT`).
- **What still needs manual/browser verification:**
  - Playing a full game to checkmate and stalemate in the browser UI, including promotion picker selection and move-sound playback.
  - Walking through every route (`/`, `/progress`, `/play`, `/stats`, `/versions`, `/review`, `/settings`, `/about`, and `404`) at both desktop width and `360px` mobile width.
  - Verifying `VITE_USE_MOCKS=true` demo mode interactively vs `VITE_USE_MOCKS=false` backend-offline error states.
- **How to run locally:**
  ```bash
  npm run dev
  ```
  To preview with demo data before `/backend` is built:
  ```bash
  # PowerShell
  $env:VITE_USE_MOCKS="true"; npm run dev
  ```

---

## 2. Backend Endpoints & Live Data (Out of Scope — `/backend` Untouched)

Per the frontend-only scope and [`PLAN.md`](../PLAN.md), `/backend` was not created or modified. The following flows are wired in [`src/api/client.ts`](../src/api/client.ts) and [`src/types/api.ts`](../src/types/api.ts), and will become live as Days 1–10 are implemented:

| Endpoint | Used By | Planned Day |
| :--- | :--- | :--- |
| `POST /move` | `PlayPage` (`Vs Clone` mode) | Day 1 / Day 4 |
| `POST /draw-offer` | `PlayPage` (`Draw` button in clone mode) | Day 1+ |
| `GET /stats/{username}` | `StatsPage` (openings, time-loss split, fun facts, blunders) | Day 3 / Day 8–9 |
| `POST /clone`, `GET /clone/status`, `POST /clone/cancel` | `OnboardingPage`, `ProgressPage` | Day 7 |
| `GET /versions/{username}`, `POST /models/import`, `DELETE /models/{username}`, `DELETE /data/cache/{username}` | `VersionsPage`, `SettingsPage` | Day 10 |
| Stockfish move-by-move evals & graph data | `ReviewPage` (currently layout preview only) | Day 8 |

---

## 3. Assets & Environment Notes

- **Piece Sets:** `@lichess-org/chessground@10.5.0` bundles only `chessground.cburnett.css` piece SVGs in its `assets/` folder. Rather than referencing non-existent assets or inventing external URLs, `SettingsPage` offers `cburnett` and `alpha` (high-contrast CSS filter) until custom piece SVGs are added if desired.
- **Node Engine Warning:** `npm install` emits `EBADENGINE` because `@lichess-org/chessground@10.5.0` declares `node >= 24`, while this machine currently runs Node `v22.14.0`. All builds, lints, and tests succeed on `v22.14.0`.
- **Root vs `/frontend` Folder:** The React app remains at the repository root (matching `src/api/client.ts` and `src/types` paths) rather than `/frontend/` shown in [`PLAN.md`](../PLAN.md). Move into `/frontend/` before or during Day 1 if you want `/frontend` and `/backend` as sibling directories.
