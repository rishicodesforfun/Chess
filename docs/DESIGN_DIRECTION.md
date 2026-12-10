# The Mirror — frontend design direction

Status: approved with the recommended options. Implementation and verification are recorded in `FRONTEND_VERIFICATION.md`.

Read alongside `../PLAN.md`, `FRONTEND_DESIGN.md`, `FRONTEND_AUDIT.md`, and `PENDING_CHANGES.md`. This proposal preserves the existing frontend at the repository root. It does not touch `/backend`, game rules, `src/api/client.ts`, `src/types`, mock mode, persisted settings, or working tests. Existing uncommitted work remains intact. The older audit describes earlier code; its findings are context, not proof that a bug still exists.

## 1. Concept and composition

**Play Yourself. The Mirror: your games become an opponent you recognise.**

Exactly three signature ideas:

1. A real, read-only Chessground board above its vertically flipped, faded, cool-tinted reflection on Landing. The headline is **“Play yourself.”**
2. Insights as large, actionable story moments, with an equally useful sortable Table view.
3. Consistent duality: **YOU = amber; CLONE = teal**. Labels, shapes, line styles, and legends carry the same meaning without colour.

The visual language is editorial: large serif headlines, precise sans-serif controls, generous whitespace, fine neutral rules, and flat sections. Cards identify a task or a grouped control; they do not wrap every page. Landing is an explanation with an inline entry point. Play is a chess workspace. Insights is a sequence of findings.

Expressive surfaces: Landing and Insights Story. Tool surfaces: Hub, progress, Play, Insights Table, Review, My Clone, comparison, Settings, About. No scroll hijacking, pinned scenes, or parallax. No custom cursors, gradient blobs, stock illustrations, emoji, autoplay sound, WebGL, or 3D. Borrow principles only; reproduce no existing website.

## 2. Exact tokens

All colours, fonts, sizes, spacing, radii, shadows, motion and stacking values live in `src/styles/tokens.css`. Other styles reference tokens. Initial preference is system; preserve a user's saved explicit theme and every existing settings value.

### Colour

| Role | Dark | Light |
| --- | --- | --- |
| Canvas | `#101312` | `#F7F7F2` |
| Surface | `#191D1B` | `#FFFFFF` |
| Raised surface | `#242A27` | `#EBEEE8` |
| Primary text | `#F3F5EF` | `#18201C` |
| Secondary text | `#B9C3BA` | `#4B5A50` |
| Decorative rule | `#39423C` | `#CDD4CB` |
| Control boundary | `#748378` | `#718075` |
| YOU / amber | `#F1BB66` | `#80500C` |
| YOU soft fill | `#30271B` | `#F6E7CB` |
| CLONE / teal | `#71D1C4` | `#12665D` |
| CLONE soft fill | `#182E2B` | `#DDEFE9` |
| Primary button fill | `#F1BB66` | `#80500C` |
| Primary button text | `#101312` | `#FFFFFF` |
| Focus ring | `#F3F5EF` | `#18201C` |
| Danger | `#FF9B9B` | `#A32332` |
| Danger soft fill | `#351D23` | `#FCE8EC` |
| Success | `#C0D8B5` | `#395B2D` |
| Warning | YOU amber | YOU amber |
| Information | CLONE teal | CLONE teal |

One neutral scale supports both themes: `#101312`, `#191D1B`, `#242A27`, `#39423C`, `#4B5A50`, `#718075`, `#748378`, `#B9C3BA`, `#CDD4CB`, `#EBEEE8`, `#F3F5EF`, `#F7F7F2`, `#FFFFFF`.

Default board squares: light `#D9DDD4`, dark `#7B867F`, frame `#39423C`. Pieces keep their existing black/white identity. Coordinates use `#18201C` on light squares and `#FFFFFF` on dark squares. YOU arrows use amber; CLONE arrows use teal, identified by the adjacent move label and player legend. In friend mode label players White and Black rather than calling a person a clone. Retain saved board themes and piece choices; do not silently recolour a saved preference.

Normal text must achieve 4.5:1, large text 3:1, and interactive boundaries/focus indicators 3:1 against adjacent backgrounds. Decorative rules never supply the sole control boundary. These are design targets, not a completed accessibility audit; verify actual rendered combinations, chart strokes, overlays, focus rings and board highlights before acceptance.

### Type

Three families, locally bundled as WOFF2 via Fontsource, with licence notices retained:

| Use | Font and weights | Fallback |
| --- | --- | --- |
| Expressive headings | Fraunces, 600, upright | Georgia, serif |
| UI and body | Inter, 400 / 500 / 600 | system-ui, sans-serif |
| Numbers, SAN, percentages | JetBrains Mono, 400 / 500 | ui-monospace, monospace |

Use `font-display: swap`; no Google Fonts links or runtime font requests. Load only required Latin weights/subsets. Numbers use tabular figures. Page prose remains sans-serif; display type does not enter dense controls.

Type tokens: xs `0.75rem`, sm `0.875rem`, base `1rem`, lg `1.25rem`, xl `1.5rem`, 2xl `2rem`. Page title `clamp(2rem, 4vw, 3.5rem)`. Hero `clamp(3.5rem, 8vw, 8rem)`. Story number `clamp(4.5rem, 13vw, 11rem)`. Display line height `0.98`, heading `1.12`, body `1.5`, control `1.25`; display tracking `-0.035em`. Prose width `62ch`.

### Geometry and layers

- Spacing: 1 = 4px, 2 = 8px, 3 = 12px, 4 = 16px, 5 = 20px, 6 = 24px, 8 = 32px, 10 = 40px, 12 = 48px, 16 = 64px, 24 = 96px, 32 = 128px.
- Radius: small 4px, medium 8px, large 12px, pill 9999px. Boards use 4px, not rounded playing squares.
- Shadows: small `0 2px 8px #00000014`; medium `0 8px 24px #00000024`; dialog `0 24px 64px #00000040`. Shadows are static.
- Content maximum 1280px; desktop sidebar 224px; Play panel 320px; mobile gutters 16px; desktop gutters 32px. Full shell begins at 960px. Play uses two columns at 1100px, stacks below that. Board maximum 720px; width always constrained by available space.
- Controls have a minimum 44px target and 2px focus outline with 3px offset. Mobile bottom navigation reserves 64px plus safe-area inset; page padding prevents covered content.
- Z-index: base 1, board overlay 20, sticky 30, navigation 40, modal 50, toast 60.

## 3. Motion contract

Use `motion/react` for component/route feedback and Lenis only on Landing and Insights Story. Lazy-load expressive motion with those surfaces; destroy Lenis on exit, Table selection, or reduced-motion changes. Native touch and keyboard scrolling remain available; no scroll snapping or scene pinning. A simpler implementation would use native scrolling throughout; this proposal retains the requested Lenis scope pending approval.

Exact duration tokens: press 120ms, hover/focus feedback 160ms, micro 200ms, panel 280ms, route 320ms, hero reveal 640ms, story reveal/count 800ms. Shared easing: `cubic-bezier(0.22, 1, 0.36, 1)`. Lenis wheel interpolation duration 0.8 seconds, using the same easing; native touch scrolling. Landing-only magnetic primary button moves at most 3px with a fine pointer, resets on blur/leave, and never moves its hit target. Headline reveal travels 12px over 640ms, once per visit; accessible text is a single complete heading.

Only transform and opacity animate. Progress fills use `scaleX`, not animated width; charts reveal with opacity, not animated geometry. Story counts update text over 800ms without announcing every frame; assistive technology receives the final value. Never count dates, identifiers or small-sample warnings.

One piece-feedback spring: stiffness 320, damping 30, mass 0.8. Preserve Chessground's working piece animation implementation rather than layering a second Motion animator over its pieces. Use its existing fast/normal/off preference (target 120/180/0ms); the spring applies only where an existing piece-related overlay can use it without replacing board internals. This is an explicit proposed interpretation of “one spring for pieces.” Legal moves and API calls commit immediately; no input waits for animation. Tool screens use feedback only, with no entrance choreography on the board.

Hero script: `1. e4 e5 2. Nf3 Nc6 3. Bb5 a6`, one half-move per 900ms, hold final position 2400ms, fade out 200ms, reset while hidden, fade in 200ms. Label **“Illustrative opening”**; it is not a user's game or a trained clone. Create the board once and update it. Reflection is a second noninteractive Chessground view sharing the script position, `scaleY(-1)`, teal wash, static opacity 0.16 and a static mask; no screenshot/canvas dependency. Hide it from accessibility, remove coordinates, and disable pointer events. Pause when offscreen or the tab is hidden. Include Pause animation / Resume animation for the repeating hero.

Effective reduced motion is OS preference OR the existing user setting. Disable Lenis, magnetism, number count-up, spring movement, headline travel and scripted board moves. Hero stays at the final scripted position. Use at most an 80ms opacity fade; retain `animationSpeed: off` as off. React to preference changes without reload. Sound follows the existing sound setting and is never started by the hero.

### Licence findings, checked 2026-12-10

- [Motion upstream licence](https://github.com/motiondivision/motion/blob/main/LICENSE.md): MIT, copyright Motion B.V.
- [Lenis upstream licence](https://github.com/darkroomengineering/lenis/blob/main/LICENSE): MIT, copyright darkroom.engineering.
- Both permit use and distribution with this GPL-3.0 project, retaining their copyright and permission notices. The [FSF licence list, GNU mirror](https://ftp.gwdg.de/pub/gnu/www/licenses/license-list.html#Expat) identifies the Expat/MIT terms as GPL-compatible. Verify the exact installed releases and bundled notices when adding dependencies; no versions were installed in Phase 0.
- No GSAP. Adding it requires separate approval and licence review.

## 4. Navigation and plain language

Keep stable URLs; change labels, not public paths. Use the existing `src/config/routes.ts` and `src/content/copy.ts` as the single route/parent and interface-copy sources. Do not add another router or replace working state providers.

Before a successful import: logo and theme control only. Landing offers username import and the secondary **“Just play a game”** link, which opens friend mode without a backend. Guest Play retains a route back to Landing. Unavailable destinations are absent from navigation; a direct deep link shows a useful explanation and **“Import my games”**, without a redirect loop.

After import: desktop left sidebar / mobile bottom bar with exactly **Play, Insights, My Clone, More** (icon plus visible label). More opens Review, Settings, About; it is a menu, not a fifth destination. Logo opens Hub. Hub remains reachable without adding a fifth nav item. Active states use text and a marker. Every route has an H1 and nested routes have a breadcrumb. Theme control supports system/light/dark and names its current choice.

| Screen | URL | Parent fallback |
| --- | --- | --- |
| Landing / Hub, depending on import state | `/` | none; remain at app home |
| Import and training | `/progress` | `/` |
| Play | `/play` | `/` |
| Insights | `/stats` | `/` |
| My Clone | `/versions` | `/` |
| Compare versions | `/versions/compare` (proposed new route) | `/versions` |
| Review | `/review` | `/play` |
| Settings | `/settings` | `/` |
| About | `/about` | `/` |

Retain existing nested URLs, including `/stats/openings`, `/stats/losses`, `/stats/blunders`, `/stats/facts`, `/stats/drills`, `/versions/past`, `/versions/update`, `/versions/transfer`, `/review/analysis`, `/import/chesscom`. They select the relevant existing content or an honestly labelled placeholder. Story/Table state uses `?view=story` / `?view=table` and survives refresh; absent query defaults to Story. Unknown routes offer **“Go home”** and **“Play a game”**.

Copy examples: “Import my games”; “Opponent: Me (clone) / Friend on this computer”; “Playing strength: about 1500”; “My Clone”; “Insights”; “View progress”; “Try again”. A base model must be called “Base opponent”, never a personal clone. Keep internal rating-band values and feature folder names unchanged. Icon-only controls require both tooltip and aria-label. One dominant action per screen; in Play the board is the dominant interaction, with New game secondary until the game ends.

Mock mode always shows a visible **“Demo data”** badge, including story moments. Production never substitutes fixtures after an API failure. The Landing preview shows structural sample labels without invented numeric claims; numeric samples use existing fixtures only in mock mode and show both Sample data and Demo data.

## 5. Text wireframes

### Landing

```text
[Play Yourself logo]                                 [Theme: System]

Play yourself.                       [real Chessground board]
An opponent built from your games.   [Pause animation]
Recognise your habits.               [cool faded reflection]
Find your next thing to practise.    Illustrative opening

[Lichess selected] [Chess.com — Coming soon]
[Lichess username____________] [Import my games]
Just play a game →
Your games stay on this computer.

How it works
01 Import your games     02 Build your clone     03 Play and learn
                          (locally, on your CPU)

What you'll see — Sample data
[Opening insight structure] [Repeated mistake + board structure]
[no claimed personal results; fixture numbers only in mock mode]

[About & licence]                                    [GPL-3.0]
```

At 390px: header, headline, explanatory copy, form, secondary link, board/reflection, steps, preview, footer. The import action remains above the animated board. Hero does not steal focus or accept moves. No full nav before import.

### Hub

```text
[sidebar: Play / Insights / My Clone / More]     [Theme] [Demo data*]
Home
Welcome back, {username}.

[Next action — one dominant card]
  Job active: Finish building your clone        [View progress]
  Else >=100 new games: Your clone can catch up [Update my clone]
  Else ready version: Meet your current self    [Play my clone]
  Else: No playable clone yet                  [Build my clone]

[A finding from your games — real sentence/value] [Explore Insights →]
My Clone: {version}, {games used}, {created date}  [View versions →]
```

Show one next-action branch. No fabricated percent, ready status, version or teaser. At 390px stack these sections above the four-item bottom nav. If no real finding exists, explain that analysis is needed and offer View progress or Try again. Until surprise ranking is agreed, title the teaser “A finding from your games”, not “Your most surprising stat”.

### Play

```text
[shell / guest minimal header]
Home / Play                                             [Shortcuts]
Play

[Opponent: Me (clone) ▼] [Version ▼] [Playing strength: about 1500]
[Viewing move N — Return to live game]   (only while browsing)

[                                      ]  [CLONE · teal · version]
[                                      ]  [YOU · amber · side]
[          CHESSGROUND BOARD            ]  [captured pieces/material]
[                                      ]  [clickable move pairs]
[                                      ]  [First Previous Next Live]
[                                      ]  [Flip] [Resign] [Offer draw]
                                          [New game] [Sound: on/off]
                                          [status / retry / result]
```

At 390px: title/setup, history bar, full-width board, compact player/capture rows, move list and labelled controls; bottom tabs only for imported users. Player cards follow actual side/orientation; role colours never change because the board flips. Browsing locks board input and never changes the live game. Preserve legal destinations, promotion, confirmation, result handling, shortcuts, API calls and sound settings. Review links use real moves; no fake clocks or evaluations.

### Insights

```text
[shell]
Home / Insights                         [Story selected | Table]
Insights                                [Demo data*]

Moment 1 / 3 · Losing openings
{ONE HUGE REAL NUMBER}
{One sentence explaining this opening loss delta and sample size}
[small labelled opening comparison chart]
[Practise these positions] OR [Inspect this opening]

Moment 2 / 3 · Time and mistakes
{ONE HUGE REAL NUMBER} + one sentence + small labelled chart
[Inspect these losses]

Moment 3 / 3 · Repeated mistakes
{ONE HUGE REAL NUMBER} + one sentence + small phase chart
[real mini-board example, Early signal where applicable]
[Practise these positions] OR [Inspect these positions]

Table view: headings, filters, sortable columns with aria-sort,
sample counts, accessible loss table, pattern examples/actions.
```

Story moments use `min-height: calc(100svh - shell height)` and can grow with content or zoom; ordinary scrolling, no fixed-height clipping. At 390px the same information stacks. Counts animate once on entry. Empty moments become clear missing-data messages with a useful next step. Opening deltas retain minimum 10-game eligibility. Time-loss and blunder counts remain separate measures; never add or portray them as mutually exclusive without supporting data. Use “fine position / bad position” only when returned by the API. Every chart has labels, units, counts and a text alternative. Warm/cool series mean YOU/CLONE only; loss categories use neutrals and patterns rather than falsely suggesting a clone comparison.

## 6. Other screens and states

- Progress: Fetch → Analyse → Train → Ready; real reported percentage, stage text, Cancel, Retry on error. If no percentage is available, say “Checking progress” without a simulated value. Rotate only returned fun facts every 8 seconds, with pause control; don't announce each rotation. Leaving the route does not cancel the job: visibly explain that it continues and provide Return to progress. Confirmation is reserved for explicit cancellation.
- My Clone: real version list and dates, comparison selection, Play your past self, update CTA only when the response reports at least 100 new games. Export/import controls distinguish existing metadata transfer from a complete weights archive; unavailable complete transfer is “Soon — Day 10”. No invented endpoint.
- Review: keep move browsing. Real evaluation data only; missing engine analysis is “Soon — Day 8” per the plan, subject to the conflict below.
- Settings: keep state schema, persistence, preference semantics, board choices, and data-management behaviour; reorganise into Appearance, Board and sound, Local data. Destructive confirmations stay explicit.
- About: GPL notice, actual dependency credits and local privacy statement. Include Motion/Lenis/font notices when installed. Explain games are downloaded from Lichess; avoid promising the app never connects to the internet.
- All data screens: loading text with `aria-busy`, empty explanation + a verb action, error + Try again or relevant recovery. No fake loading percentages. Static About/Landing need no artificial data-loading state but inherit route loading/error recovery.
- Placeholders: “Soon” plus exact PLAN day and return action. Day 3 openings/basic losses; Day 7 training; Days 8–9 analysis/patterns; Day 10 versions/full transfer; after Day 10 drills/Chess.com. Do not turn already working capabilities into placeholders.

## 7. Back behaviour — tests before implementation

Browser history and chess move history are separate. Keep the existing React Router. Record app-owned history entries so in-app Back can use a known same-app predecessor; `history.length` alone cannot prove that. Otherwise use the explicit parent in routes.ts, and remain home at the root. Browser Back may naturally return to the website that preceded the app; the **in-app** Back control never does.

First write failing tests for browser back/forward, initial deep links, refresh, same-app Back, external-entry fallback, root, and query-state navigation. Preserve and extend the existing uncommitted navigation tests; do not replace them merely to make checks green.

Dialogs/More add a history entry on open. Browser Back closes the top overlay before leaving its screen; Escape and Close consume that entry without navigating the underlying page. Forward restores a valid overlay or safely discards stale game-specific state. Preserve focus trapping and return focus to the opener. A required promotion/move-confirmation dialog closes by cancelling its pending input. No double-pop on Escape, nested overlays or rapid Back. Add tests for each, including resign/game-over dialogs and navigation while an overlay is open.

Move-list controls and ArrowLeft/ArrowRight/Home/End change only viewed ply. Test that live moves/FEN/result remain unchanged, board moves are blocked in history, and Return to live restores the latest position. Browser forward/back never stands in for these chess controls.

## 8. Disagreements, ambiguities and approval decisions

These are implementation gates; do not silently resolve conflicts with PLAN.md or existing contracts.

1. **Practice versus the plan.** PLAN places weak-spot training after Day 10; code has a drills placeholder. Option A (recommended): moments offer working Inspect opening/loss/position actions now, with practice visibly Soon — after Day 10. Option B: approve a new frontend-only local position-practice flow, defining its success criteria separately. The requested universal “Practise these positions” button cannot honestly imply an implemented drill today.
2. **Review timing.** PLAN Day 8 supplies position analysis, while current copy/routes put evaluation review after Day 10. Option A (recommended): label analysis availability Day 8 and keep unavailable graph/review UI honest. Option B: keep after-Day-10 review copy and explicitly revise the plan. Neither date establishes that an evaluation endpoint exists.
3. **Import gate and teaser.** A saved username exists before successful import; the context has no import-complete flag, and fun facts have no surprise score. Option A (recommended): infer available capabilities from successful existing stats/job/version responses, use a small frontend-only persisted import-completion marker, and choose the largest positive eligible opening loss delta as the teaser (fallback to a neutrally labelled returned fact). Option B: unlock the shell immediately after a job is accepted and call the teaser simply “A finding”. Neither requires a new backend contract; confirm the intended meaning of “after import”.
4. **Sample data.** The brief requests a Sample data preview and also forbids fake data outside mock mode. Proposal: structural previews in production; existing numeric fixtures only in visibly labelled mock mode. Approve numeric production samples explicitly if that was intended instead.
5. **Pieces and motion.** The requested spring must not replace Chessground's working piece animation. Approve the feedback-only spring interpretation in section 3, or explicitly authorise a board-animation change. Native scrolling throughout would also be simpler than Lenis; the specified stack remains the proposal.
6. **Prior design spec.** The new brief changes the earlier single accent, two fonts, dark-first default, zero-duration reduced motion and sitemap labels. Treat approval of this document as approval to supersede those presentation decisions only. Preserve saved preferences and all behavioural contracts.

Other concerns noticed, not fixed: the pending document reports a Node/Chessground engine-version mismatch and a short licence pointer rather than full GPL text; both need current verification before any follow-up. The working tree already includes API and game-logic modifications unrelated to this Phase 0 change. Do not stage or overwrite them.

## 9. Build sequence and success checks after approval

Before UI edits: resolve the gates above, capture current production bundle sizes, run the existing baseline checks, and write/observe failing navigation tests. Then follow the requested order with a small scoped commit per step. No backend/day progression is implied by implementing its presentation placeholder.

| Step | Success check |
| --- | --- |
| Tokens and fonts | All three families work offline; system/light/dark and saved settings work; token contrast checks pass. |
| Shell and navigation | Four imported-user items; minimal guest header; route/back/overlay/deep-link tests pass, with no dead tabs. |
| Landing | Product explained before entry; legal scripted board/reflection; accessible Pause; static reduced-motion view; no fixture leak. |
| Play | Existing game tests pass; labelled controls, move-history lock, promotion, results, sound/settings and friend mode work. |
| Insights | Every returned-data moment leads to a working action; Story/Table survive refresh; charts and tables agree; missing data stays honest. |
| Hub and My Clone | One correct next-action branch; real summaries; update threshold respected; unavailable transfer/compare data identified. |
| Remaining screens | Review/settings/about/404/nested routes retain behaviour and useful recovery. |
| Polish | Keyboard walkthrough, responsive screenshots, reduced-motion checks, accessibility results and bundle comparison documented. |

At each implementation step run typecheck, lint, tests and production build. Record pre-existing failures separately. Commit only scoped work; existing uncommitted edits require careful attribution rather than blanket staging.

Final verification: report total emitted JS/CSS raw and gzip sizes before/after, entry-route cost, lazy expressive chunks and fonts separately. Screenshot every registered route plus 404 at 1440px and 390px with reduced motion on/off, saving in `docs/screenshots/`; include representative light/dark, guest/imported, loading/error/empty and labelled demo states. Keyboard-only path: Landing → friend Play → import/demo Insights → Back; verify focus after navigation and overlays. Run axe, reporting violations (axe has no numeric score), or Lighthouse with its actual accessibility score. Document every unfixed finding. If browser automation is unavailable, state exactly which visual, keyboard, history and accessibility checks remain unverified.

Phase 0 success check: this document contains concrete choices, wireframes, motion/licence rules, navigation contracts, conflicts, and measurable build checks. Phase 0 does not claim a new UI, test result, bundle measurement, screenshot or accessibility score. Stop here for the user's reply.
