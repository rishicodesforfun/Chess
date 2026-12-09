# Play Yourself: 10-Day Build Plan

A local app that downloads a player's games from Lichess (Chess.com later), fine-tunes a human-like chess model on their moves, and lets them play against a clone of themselves. It also shows where they lose, why they lose, and which blunders repeat.

## Context for the coding agent

Read this section first before touching anything.

- **Runs locally on a laptop. No GPU, no cloud.** Everything must work on CPU. Do not add anything that needs a paid service.
- **Existing code:** React + TypeScript + Vite frontend with `@lichess-org/chessground` and `chess.js`. Keep it and extend it.
- **Backend:** Python + FastAPI. Storage is SQLite in a local file. No Redis, no Celery. Slow jobs run in a background process and write their progress into SQLite.
- **Base model:** Maia (open weights, trained to predict human moves by rating band). We do not train from scratch. We fine-tune only the last layers on one user's games.
- **Playing a move:** sample from the model's move probabilities. No MCTS, no search. The clone should make human mistakes.
- **Engine for analysis:** Stockfish, used only for blunder detection.
- **Licence:** GPL-3.0 (chessground, python-chess, Stockfish). Keep the project open source.
- **Rules for every day:** each day ends with something that runs and can be demoed, tests for any logic that can be tested, and one clean commit. Do not start the next day's work early.

## Repo layout (target)

```text
/frontend            existing React app
/backend
  app.py             FastAPI entry
  fetch/             lichess.py, chesscom.py (later)
  db.py              SQLite helpers
  stats/             openings.py, time_loss.py, blunders.py
  model/             load.py, play.py, dataset.py, finetune.py
  jobs/              worker.py
  tests/
/models              saved weights, one folder per user, versioned (v1, v2...)
/data                games.sqlite, engine eval cache
PLAN.md
```

## Day 1: Backend skeleton and board talks to it

**Build**
- Create `/backend` with a FastAPI app and one endpoint: `POST /move` takes a FEN, returns a random legal move (use `python-chess`).
- Add CORS and a health check endpoint.
- Change the frontend so the opponent's move comes from the backend.
- While here: fix the Chessground issues (update the board instead of recreating it, pass legal move destinations and turn colour, add a promotion picker).

**Done when:** you play a full game against a random-move opponent in the browser.

**Test:** `/move` never returns an illegal move over 1,000 random positions.

**Commit:** `feat: fastapi backend with random-move opponent, board fixes`

## Day 2: Fetch and cache games from Lichess

**Build**
- `fetch/lichess.py`: stream games from `/api/games/user/{username}` as PGN. Request clocks, openings, and evals if available. Use `rated=true`, a `max` cap, and one request at a time.
- Parse each game into: game id, date, colour played, result, termination, opening name and ECO, opponent rating, moves, clock times.
- `db.py`: store games in SQLite, deduplicated by game id. Save the timestamp of the newest game so later fetches use `since`.
- CLI command: `python -m backend.fetch.lichess <username>`.

**Done when:** running it on your own account fills the database, and running it again adds nothing new.

**Test:** parse a saved sample PGN and check every field. Re-import gives no duplicates.

**Commit:** `feat: lichess fetcher with sqlite cache and dedupe`

## Day 3: Stats screen (no ML yet)

**Build**
- `stats/openings.py`: per colour, per opening, with wins/draws/losses. Rank by loss rate compared to the player's overall loss rate. Ignore openings with fewer than 10 games.
- `stats/time_loss.py`: count losses by termination (time forfeit, checkmate, resignation).
- Fun facts: total games, most-played opening, highest-rated opponent beaten, longest win streak, best and worst hour of day.
- Endpoint `GET /stats/{username}` and a frontend stats page.

**Done when:** you see real facts about your own games in the browser.

**Test:** known small fixture of games gives exact expected counts.

**Commit:** `feat: openings loss table, time-loss split, fun facts page`

## Day 4: Load Maia and play it

**Build**
- `model/load.py`: download and load the Maia weights, check the licence, note it in the README.
- `model/play.py`: board to input encoding, forward pass, mask illegal moves, sample a move from the probabilities. Add a temperature setting and a rating-band setting.
- Replace the random opponent from Day 1 with this.
- Measure and print the time per move on your laptop.

**Done when:** you play a game against Maia on your board and it plays believably.

**Test:** the sampled move is always legal. Sampling many times from one position gives the expected spread.

**Commit:** `feat: maia base model plays human-like moves`

## Day 5: Training data and the baseline score

**Build**
- `model/dataset.py`: turn the user's games into (position before the move, move they played) pairs. Only the user's own moves.
- Split by **game**, not by move: 85% train, 15% held out. Save the split so it never changes between versions.
- Evaluate the base model on the held-out set: top-1 move match, and average log-loss.

**Done when:** you have a baseline number, for example "base Maia matches 52% of your moves".

**Test:** no game appears in both train and held-out. Move encoding round-trips.

**Commit:** `feat: dataset builder, fixed holdout split, baseline eval`

## Day 6: Fine-tuning on CPU

**Build**
- `model/finetune.py`: freeze most of the network. Run every training position through the frozen part once and cache the outputs to disk. Train only the last layers on the cached features.
- Save the result to `/models/<user>/v1/` with a small metadata file (games used, date, accuracy before and after).
- Time the whole run on your laptop and write the number in the README.

**Done when:** held-out accuracy goes up compared to Day 5, and you can play the fine-tuned clone.

**Test:** training on a tiny set lowers the loss. Saved weights load and give identical outputs.

**Commit:** `feat: cpu fine-tuning with cached features, versioned weights`

## Day 7: Background job, progress bar, trivia screen

**Build**
- Run fetch, stats and fine-tune as a background process. It writes its stage and percentage into a `jobs` table in SQLite.
- Endpoints: `POST /clone` starts the job, `GET /clone/status` returns progress.
- Frontend: progress bar plus the fun-facts screen from Day 3 showing while training runs. Stats are computed before training starts, so they are ready immediately.

**Done when:** you enter a username, watch facts while it trains, and end up playing the clone without touching the terminal.

**Test:** a job that fails midway shows an error status and can be restarted.

**Commit:** `feat: background clone job with progress and trivia screen`

## Day 8: Blunder detection with Stockfish

**Build**
- `stats/blunders.py`: run Stockfish on each position before and after the user's move. Convert the score to win probability. Flag a blunder when win chance drops by about 20 points or more (make the threshold a setting).
- Cache every engine result in SQLite keyed by FEN, so no position is analysed twice.
- Start with the most recent 200 to 300 games. Make the run resumable.
- Record per blunder: game id, move number, phase, time left, position.

**Done when:** you have a list of your own blunders with positions.

**Test:** a known hung-queen position is flagged, a quiet equal move is not.

**Commit:** `feat: stockfish blunder detection with cache`

## Day 9: Blunder types and the patterns view

**Build**
- Rule-based labels with `python-chess`: hung piece, missed capture, missed mate, fork, ignored threat, threw away a won position, other.
- Pattern report: count each label across **different games**, split by phase and time left. Show "early signal" when the sample is small.
- Frontend page listing patterns, each with clickable example positions.
- Also finish the time-loss split: lost on the clock in a fine position vs lost on the clock in a bad position.

**Done when:** the page says something true about your own play that you didn't already know.

**Test:** hand-made positions for each label.

**Commit:** `feat: blunder classification and patterns page`

## Day 10: Updates, versions, and "play your past self"

**Build**
- On launch, fetch only newer games. When 100 or more are new since the last training, show an "Update your clone" button.
- Retrain starting from the previous version and save as v2, v3. Never overwrite old versions.
- Comparison page: held-out accuracy for each version (same held-out games), opening shifts, blunder rate per version, labelled "early signal" when the gap is small.
- Version picker on the board: play v1 (past you) or the latest.
- Export a clone as a single file and import a friend's clone.

**Done when:** you play your v1 clone, update to v2, and see a comparison.

**Test:** versions never share state. Importing an exported clone gives identical moves.

**Commit:** `feat: incremental updates, version comparison, play past self, export/import`

## After Day 10 (pick any)

- Chess.com import (monthly archives API).
- "Train your weak spots": replay positions where the clone and you both tend to blunder.
- Packaging into a one-click desktop app (Tauri or PyInstaller). Do this last.
- A README with screenshots, and a short demo video for the portfolio.

## If a day runs long

Cut scope, don't skip the commit. Every day has a smaller version: ship the endpoint without the page, or the page with hard-coded data, then finish the rest the next morning.
