# Play Yourself — Chess

A local-first chess app (see [`PLAN.md`](./PLAN.md)) built with React, TypeScript, Vite, [Chessground](https://github.com/lichess-org/chessground), and [`chess.js`](https://github.com/jhlywa/chess.js).

## Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` if you want to point the frontend at a custom backend URL (`VITE_API_URL`, defaults to `http://localhost:8000`).

## Scripts

- `npm run dev` — start the Vite dev server
- `npm run build` — typecheck and build for production
- `npm run typecheck` — run TypeScript project references check (`tsc -b`)
- `npm run lint` — run ESLint
- `npm run format:check` — check formatting with Prettier
- `npm test` — run unit tests with Vitest

## License

This project is licensed under **GPL-3.0-or-later** (see [`LICENSE`](./LICENSE)), as required by `@lichess-org/chessground` (GPL-3.0-or-later). `chess.js` is licensed under BSD-2-Clause. Planned backend components (`python-chess`, `Stockfish`) are also GPL-3.0.
