# MAPS Desktop Studio

Desktop trading design prototype prepared by MASI PMO Teams.

## Run locally

The application is static HTML, CSS and JavaScript. No package installation or build is required. From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173. Use Node.js 18 or later for the checks and data importer.

Alternatively, run `node tools/serve.cjs` (Node.js 18+). The app itself still needs no installation or build. To run the browser checks, install the pinned development dependency with `npm install`, then run `npm run test:e2e`. The browser test uses an installed Google Chrome and starts its own local server if needed.

## Interactive presentation flows

- A fresh browser session opens Classic with no selected stock. Watchlist and order history remain visible. Chart, orderbook, ticket and technical analysis wait for a selection.
- Watchlist, global search, panel search, Portfolio and Screener update the shared stock. Comparison panels can unlink; the order ticket always follows the shared stock. The selected stock stays in session storage; it is not restored into a fresh browser session from saved layouts.
- Create a desk from Classic or empty, then add/remove, drag, resize, maximize, rename, duplicate and save it. Workspace options restore the last saved layout. Classic cannot be deleted and its original layout can be reset. Layouts and notes stay in local storage, including drafts.
- Executable demo limit orders fill immediately at the submitted limit; other orders remain Open. Manage an Open order to amend, withdraw or explicitly simulate a fill at its limit. One lot is 100 shares. Buy fee is 0.15%; sell fee is 0.25%. Open buy reservations include fees. Filled buys update weighted cost including buy fees; sells update cash and realized P&L after sell fees. Seed positions use their supplied cost basis.
- Portfolio, allocation, equity, buying power and execution history use the same account. Account data survives refresh; Settings can reset the sample account.
- Technical supports MA, RSI, MACD, Stochastic, signal and Daily/Weekly/Monthly filters. Stock-level Technical Analysis has SMA/EMA periods 5–200 and eight indicator details. ADX is strength and ATR is volatility, without directional Buy/Sell labels.
- EZ Finder follows method → configuration → result → stock detail. Named analyses can be saved, reopened and removed without an artificial count limit.
- Candle and Graphic use single selection, pattern preview and a draw-your-own option. Their result overlays contain stock/price/volume and stock-detail navigation, without saved-analysis, filters, chart or trading controls. Return to results keeps the prior selection.

Technical values and pattern matches are deterministic presentation fixtures, not calculations from historical OHLC data. Sketches select a repeatable demo match bucket; they are not a recognition model. Quotes use the existing dated snapshot. No real brokerage or live market connection is added.

This feature branch is for GitHub review only. Its automatic Vercel deployment is disabled in `vercel.json`; no deployment is part of this change. Main-branch hosting settings remain as they were.

## Source map

- `dist/app.js`: application shell, market data presentation and simulated account workflows.
- `dist/widgets.js`: workspaces, independent panel stock search, drag and resize.
- `dist/styles.css`: HQ Design System styling, Spoqa typography and responsive layout.
- `dist/market-data.js`: quote validation and activation.
- `dist/market-snapshot.js`: bundled, dated Yahoo Finance snapshot.
- `dist/assets/`: bundled fonts, Lucide, MAPS logo and approved stock artwork.
- `data/`: normalized snapshot and stock icon provenance.
- `tools/`: validated Yahoo snapshot importer and schema.

## Verify changes

Run these commands from the repository root:

```sh
node --check dist/app.js
node --check dist/widgets.js
node verify-workspaces.cjs
node verify-market-data.cjs
node verify-session.cjs
node verify-trading.cjs
node verify-demo-e2e.cjs
```

The browser test requires the Playwright development dependency and installed Google Chrome. It covers fresh Classic, shared/independent stocks, fake buy/sell, pending fill/amend/withdraw, Portfolio, workspace CRUD/restore/persistence, discovery flows, saved analysis, drawing and themes. Screenshots are written to ignored `test-results/`. Geometry, market snapshot and session-boundary checks remain separate.

## Team workflow

1. Clone the repository and create a short-lived feature branch.
2. Make a focused change and run the relevant checks.
3. Push the branch and open a pull request with a short description and a screenshot for visual changes.
4. Review the Vercel preview, then merge into the production branch after review.

Repository write access is managed by the repository owner. Workspaces, notes, sample orders and appearance preferences are stored in each browser; they are not shared or synchronized between collaborators.

## Vercel

Import this repository as a Vercel project. Use Framework Preset **Other**, repository root as Root Directory, no Build or Install Command, and `dist` as Output Directory. `vercel.json` declares these settings. No environment variables are required for this prototype. Once the Git integration is connected, review the configured production branch and preview deployments in Vercel.

## Design and data boundaries

Use the project's HQ Design System, Spoqa Han Sans Neo and Lucide. Preserve the original MAPS artwork. Stock gains are red and losses are blue. Buttons use 8px radius; cards use 12px.

The bundled Yahoo Finance quotes were retrieved through Firecrawl on 12 November 2026. Market timestamps are from 11 November 2026, with a reported source delay of 10 minutes. This is a dated snapshot, not a live feed. Unavailable fields display an em dash. Charts, orderbook depth, transaction tape, account data and order execution remain simulated. No real orders or financial account connection are implemented.

Do not add credentials to client files or commit environment files. `.openai/hosting.json` belongs to the existing Sites publication and is not required by Vercel.
