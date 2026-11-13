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
- Workspace tabs have independent selected stocks and ticket drafts. Watchlist/global search updates only the active tab. Multi-chart and Multi-orderbook panels start empty and independent, so each panel can show a different stock. Session storage restores those choices on refresh; a fresh session starts with empty stock panels.
- New workspace asks for its name only, then opens an empty workspace page where its type is chosen. Every type starts with no stocks selected. Add/remove, drag, resize, maximize, rename, duplicate, save and restore remain available. Classic cannot be deleted and can reset its layout. Layouts and notes stay in local storage.
- Order list columns use Order (Buy/Sell) and Lot. Display statuses are Open, Rejected, Done, Withdrawn and Ammend. Internal partial fills display Open and remain actionable. Only Open/partial orders expose direct Amend and Withdraw buttons; terminal orders have no row actions. Internal settlement states are retained for calculation compatibility.
- My Portfolio replaces Holdings; Performance and View performance are removed. Its Buy/Sell actions open a local trade dialog without navigating to Workspace or changing a workspace ticket draft. Review/Back/confirmation, fees, balance checks and reactive account updates use the same trading engine.
- Executable demo limits become Done; other limits remain Open. One lot is 100 shares. Buy fee is 0.15%; sell fee is 0.25%. Reservations include buy fees. New buy fills update weighted cost including fees; sells update cash and realized P&L after fees. Seed holdings retain their supplied cost basis.
- Technical is a Classic Workspace panel, not a Screener tab. It follows the supplied Technical Final reference: timeframe pills, Buy/Sell summary card, SMA/EMA periods 5–200, indicator rows and details with Buy/Sell dialogs. Equal MA values have no signal label. ADX shows strength and ATR volatility.
- EZ Finder uses the reference's eight preset categories plus Custom. Category → preset/configuration → Screening Results → stock detail → Stock Order. Custom supports AND/OR; named analyses can be saved, reopened and removed. Stock detail shows last price/volume, a watchlist action for EZ Finder, and Continue to Stock Order.
- Candle follows the supplied reference's **five combined preview slots**, not five library patterns. The same 15 source patterns can be combined up to five candles. Each slot supports a custom/editable High/Open/Close/Low candle with pointer, keyboard and numeric inputs. Candle settings include price/volume and wick/tail rules.
- Graphic uses the reference's 12 visual patterns, single selection, Daily/Weekly/Monthly, lookback and search settings. Candle/Graphic results have no preset dropdown, Save Analysis, chart or Buy/Sell controls; stock detail is a separate dialog. Back preserves selections.

Technical values, previous-day volumes and pattern matches are deterministic presentation fixtures, not calculations from historical OHLC data. OHLC sequences and visual patterns select repeatable demo matches; they are not a recognition model. Quotes use the existing dated snapshot. No real brokerage or live market connection is added.

References supplied for this revision:

- [M-STOCK EZ Finder / Candle / Visual prototype](https://mstock-ez-finder-prototype.ismael-putra.chatgpt.site/): category/preset names, candle library and OHLC preview, visual patterns, settings and discovery/detail/order flows, including its latest flow-update and prototype-tabs behavior.
- [M-STOCK Technical Analysis — Final tab](https://m-stock-technical-analysis-as0i6i.v2.appdeploy.ai/): summary, MA/indicator layout and stock-level interactions. Adapted to the existing MAPS desktop typography, colors and shell; source-specific hardcoded BBCA values are not copied over the selected stock.

This feature branch is for GitHub review only. Its automatic Vercel deployment is disabled in `vercel.json`; no deployment is part of this change. Main-branch hosting settings remain as they were.

## Source map

- `dist/app.js`: application shell, market data presentation and simulated account workflows.
- `dist/widgets.js`: workspaces, independent panel stock search, drag and resize.
- `dist/portfolio-orders.js`: local Buy/Sell dialogs and direct order actions.
- `dist/technical.js`: stock-level Technical panel and detail interactions.
- `dist/discovery-data.js`: category and pattern data transcribed from the supplied reference.
- `dist/discovery.js`: EZ Finder, Candle and Graphic workflows.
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

The browser test requires Playwright and installed Google Chrome. It covers empty workspace creation, three independent tab stocks/drafts, Multi Chart/Multi Orderbook persistence, Technical details, local Portfolio trading, order labels/direct actions/status filters, reference discovery categories/presets/custom rules, saved analysis, five-slot OHLC editing, graphic settings, fresh-session emptiness and themes. Screenshots go to ignored `test-results/`. Geometry, market snapshot, trading engine and session-boundary checks remain separate.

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
