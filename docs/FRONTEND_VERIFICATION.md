# The Mirror — implementation and verification

Implemented 10 December 2026, following approval of the recommended options in [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md).

## What changed

- Amber YOU / teal CLONE identity, one neutral scale, system/light/dark themes, muted stone board, and locally bundled Fraunces, Inter and JetBrains Mono fonts. Saved board palettes remain available; Mirror stone is the new default presentation without changing the settings schema.
- A minimal guest header; Play, Insights, My Clone and More after import. The logo returns to the Hub. Existing URLs remain valid, with titles, breadcrumbs and a dedicated version comparison route.
- Landing explains the product, with a real scripted Chessground board, its reflection, pause control, inline import, friend play, three steps, a labelled structural sample and privacy/licence copy.
- Play gives the board priority and puts player identity, captured pieces, version selection, move history and visibly labelled controls in the side panel. Last moves use the player identity colours and arrows. Browsing past moves blocks board input and preserves the live game.
- Insights has Story and Table views. Findings use actual response values, sample counts, labelled charts and working inspection actions. Repeated mistakes include real example positions. The selected view survives refresh.
- Hub chooses one next action from job/version responses, then shows an eligible opening-loss teaser and clone summary. My Clone retains versions and the update threshold, with comparison, past-self play and clearly named metadata transfer.
- Progress, Review, Settings, About, recovery and placeholder screens use the new system. Service errors use recovery language in the UI while retaining the API client's diagnostic behaviour.
- Motion/Lenis are restricted to the approved uses. Reduced motion stops smooth scrolling, hero scripting and count-up effects. Chessground retains its existing piece animation; the spring is limited to promotion-picker feedback.

No new product endpoints, model results or player statistics were invented. Numerical fixtures remain confined to visibly labelled Demo data mode. The production landing sample is a structural preview without claimed statistics.

## Approved scope decisions

Practice drills remain **Soon — after Day 10**. Insights offers working inspection actions now. Engine Review analysis is labelled **Day 8** and stays a placeholder without an evaluation contract. Full clone weights transfer remains **Soon — Day 10**; available JSON transfer is explicitly labelled version metadata.

The imported shell is unlocked from successful existing stats/job/version responses, with a small separate completion marker. A saved username alone does not unlock it. Hub uses the largest positive opening loss delta with at least 10 games; fallback facts are neutrally labelled.

## Checks and evidence

| Check | Result |
| --- | --- |
| Typecheck | Pass (`npm run typecheck`; also part of production build) |
| Lint | Pass, no warnings |
| Tests | 68 passing across 10 files; final captured-piece accessibility change also passed the 11 Play tests |
| Production build | Pass |
| Route screenshots | 105 PNGs in [screenshots/](screenshots/) |
| Axe accessibility | 106 scans, zero remaining violations; axe does not produce a numeric score |
| Horizontal page overflow | None in the complete route matrix |
| Browser page exceptions | None in the recorded route/flow runs |

The matrix covers all 20 registered route paths, counting the unknown-route recovery case, at **1440px and 390px**, with reduced motion **on and off**. It also captures Hub, Insights Table and the demo import landing as separate states. Additional screenshots cover five light-theme surfaces at both widths, backend-offline recovery, checkmate and promotion.

Evidence files:

- [FRONTEND_BROWSER_RESULTS.json](FRONTEND_BROWSER_RESULTS.json): 92 route/state scans and their screenshot names.
- [FRONTEND_FLOW_RESULTS.json](FRONTEND_FLOW_RESULTS.json): keyboard/game flows and 14 additional accessibility scans.
- [FRONTEND_BUNDLE_RESULTS.json](FRONTEND_BUNDLE_RESULTS.json): exact byte counts.

Representative images: [Landing desktop](screenshots/landing-1440-reduce.png), [Landing mobile](screenshots/landing-390-reduce.png), [Play](screenshots/play-1440-reduce.png), [Insights mobile](screenshots/stats-390-reduce.png), [Hub](screenshots/hub-1440-reduce.png), [comparison mobile](screenshots/versions-compare-390-reduce.png), [promotion](screenshots/play-promotion-1440.png).

### Navigation and game behaviour

New failing tests first demonstrated the guest navigation, four-destination shell and missing More menu. An additional failing test exposed an invisible history stop after Forward revisited a dismissed menu. These are now passing.

Tests cover observed internal history, parent fallback for deep links, Back/Forward and remounts, overlay dismissal, stale overlay entries and separate game history. Existing API, game rules and loading-state tests remain present.

The Chrome keyboard-only walkthrough passed for guest Landing → Play → Back and demo Landing → import/progress → clone Play → Insights → Back. Browser checks also passed for dialog Back/Forward/Escape, Table refresh/sorting, legal board moves, input blocking in move history, returning live, and game/palette restoration after refresh. A real board game reached checkmate; a second legal sequence exercised the promotion picker and selected a knight.

The browser pass caught and fixed missing direct-route styles on Review, comparison overflow at 390px, a non-focusable horizontal table, invalid accessible names on captured-piece indicators, and insufficient coordinate contrast on the neutral board. Neutral-board coordinates now achieve approximately 4.95:1 against the darker square.

## Bundle comparison

Decimal KB. Totals sum all emitted chunks, so they are not a single-route download. Gzip totals use Python's gzip implementation consistently before and after; font files are already compressed WOFF2.

| Asset | Before raw | After raw | Before gzip | After gzip |
| --- | ---: | ---: | ---: | ---: |
| JavaScript | 425.6 KB | 596.1 KB | 139.2 KB | 201.0 KB |
| CSS | 39.1 KB | 54.9 KB | 10.6 KB | 15.1 KB |
| Self-hosted WOFF2 | 0 KB | 133.5 KB | — | — |

The increase is approximately **61.8 KB gzipped JS**, **4.5 KB gzipped CSS**, plus the local fonts. Landing/Story scrolling and animation remain in lazy chunks. The shared Motion code is also used for promotion feedback. The main JS entry grows from about 298.7 KB to 309.2 KB raw; Vite reports approximately 96.0 KB to 99.7 KB gzip for that entry.

## What stayed unchanged

`/backend`, `src/api/client.ts`, `src/types`, `src/features/play/gameLogic.ts` and `src/state/SettingsContext.tsx` are unchanged against the starting committed frontend state. Existing game orchestration, mock behaviour and settings semantics were retained. Working tests were extended or adapted to changed presentation labels, not removed. Existing concurrent work was preserved.

Motion and Lenis use MIT licences compatible with this GPL-3.0 project. Font licences and the exact installed library notices are retained in [public/THIRD_PARTY_NOTICES.txt](../public/THIRD_PARTY_NOTICES.txt) and linked from About. No GSAP was added.

## Limits and unrelated findings

- Live import, CPU training, trained-model inference, complete clone transfer and engine evaluations were not exercised against a running backend. Their API contracts were left untouched. Populated evidence uses the existing labelled mock mode; offline errors use real mode.
- A full browser stalemate sequence, audible sound output, assistive-technology walkthrough and Safari/Firefox were not verified. Existing rule tests remain passing. Axe results are evidence for the scanned states, not a claim of complete WCAG conformance.
- Verification used local Vite servers and Chrome. Other hosts must serve the SPA entry for deep links; no external deployment was performed.
- Node is 22.14.0, while Chessground declares Node >=24. The build and tests pass here; the engine mismatch remains.
- `npm audit` reports three existing development-tool findings: `@vitest/mocker` (moderate), `tinypool` (critical) and `vitest` (critical through its dependency tree). npm proposes a major Vitest upgrade. No unrelated test-tool upgrade was made.
- The existing short GPL licence pointer was left unchanged.

No further design decisions are needed for this approved scope.

## Reproduce browser checks

Start the real-mode server on port 4173 and the existing mock-mode server on 4174 in separate terminals:

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 4173 --strictPort
```

```powershell
$env:VITE_USE_MOCKS='true'
npm.cmd run dev -- --host 127.0.0.1 --port 4174 --strictPort
```

Then run `node scripts/verify-frontend.mjs` and `node scripts/verify-flows.mjs`. They use installed Chrome when a Playwright Chromium download is unavailable; `CHROME_PATH` can select another executable. These scripts do not contact or modify backend source files.
