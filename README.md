# MAPS Desktop Studio

Desktop trading design prototype prepared by MASI PMO Teams.

## Run locally

Use Node.js 22+ and the protected preview server. Configure the three private values in an ignored `.env.local` first; see [Private prototype access](docs/private-prototype-login.md). From the repository root:

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173. Sign in with the assigned User ID and password. The QR image cannot sign in and credentials are not displayed on the login screen.

The account menu shows the app version and the date and time of the latest `main` update included in the checkout, in WIB. The version uses `0.xxx`, with one count per changelog entry and at least three digits. The version link opens a new tab with the history of changes integrated through that revision. The build and local startup use the available Git history and the bundled changelog baseline. Use a full checkout to include changes outside the baseline.

Run `npm test` for unit checks or `npm run test:user-id-login` for the protected browser flow. Browser checks use installed Google Chrome and authenticate against the local server using the private environment configuration. Do not serve `dist` with a generic static server: it does not enforce the authentication gate.

## Interactive presentation flows

Settings opens as a closable dialog over the current page, from either the sidebar or account menu. Close it with the X, Escape or its backdrop; the underlying page stays in place. Its selected categories use the sidebar’s orange text and selection background. Appearance, Workspace and Help & data remain separate categories inside the dialog.

Keyboard shortcuts use Command on macOS and Ctrl on Windows/Linux: K searches stocks, Shift+K searches actions, Shift+F maximizes/restores the active panel, B opens Buy, S opens Sell, O opens Orders, / opens shortcut help, and Shift+S saves the workspace. Settings has a category sidebar and General/Trade hotkey tabs, showing the detected platform. Each shortcut can be disabled locally; Reset hotkeys restores defaults. Buy/Sell and Orders open closable windows from any page without navigation. Buy/Sell use the current or last selected stock; reopening the existing form preserves its quantity. Workspace ticket drafts remain independent. Trading shortcuts also work from focused fields; existing dialogs retain their keyboard context. Embedded charts keep their own keyboard handling; focus the panel header to use MAPS shortcuts. Run `node verify-keyboard-e2e.cjs` for platform, preference and global-window checks.

- Classic has one all-stocks Running Trade, two charts, two orderbooks and two Buy / Sell tickets, with ADRO and BBCA as initial row defaults. Every stock panel, including Technical and Fundamental, has an independent stock picker. There is no shared focus selector or default Order Center; each ticket retains its own draft and market selection. Other single-stock desks open with AADI in linked setup A. Changing any stock-dependent widget updates all panels in that setup. Global search and Watchlist open the issuer detail page while retaining workspace choices and drafts. Account-wide order history remains a list. Fundamental sits to the right of Technical.
- Buy/Sell tickets and Fast Trade offer Tunai, Regular and Nego, preserving the selection in review, orders and executions. Broker stock search shares the workspace picker. Panel scrollbars are hidden while scrolling remains available. See [Broker/order polish](docs/broker-order-market-polish.md).
- Setup letters are hidden; stock synchronization is preserved. Multi-chart and Multi-orderbook use separate groups; Swing layouts link each chart/orderbook pair while keeping other pairs independent. A stock change affecting an unsent ticket requires confirmation before any panel changes.
- Choosing a template opens it immediately with its default template name. When leaving an edited template, Save workspace offers that name in an editable field; Exit without saving discards edits back to the last clean state, and Cancel stays in place. An unchanged template needs no save prompt. The + control opens a New tab with templates and Create workspace, using the lowest number available among open tabs. Create workspace and the New workspace button in the gallery open a dotted canvas with Add widget, without a naming dialog. Only the active New tab has an orange dot; named workspace/template tabs do not. Stock panels populate immediately from the demo blue-chip pool without submitting orders. Single-stock desks use AADI and synchronize all stock panels; comparison groups remain independent. Older random single-stock layouts migrate once without changing geometry; later selections and snapshots persist. Ticket drafts survive same-session reloads. Add/remove, drag, resize, maximize, rename, duplicate, save and restore remain available.
- Order list columns use Order (Buy/Sell) and Lot. Display statuses are Open, Rejected, Done, Withdrawn and Ammend. Internal partial fills display Open and remain actionable. Only Open/partial orders expose direct Amend and Withdraw buttons; terminal orders have no row actions. Internal settlement states are retained for calculation compatibility.
- My Portfolio replaces Holdings. Portfolio also has History (All/Realized with month subtotals, fee entries and a realized-type filter) and Performance (Total Equity, return vs IHSG, Daily/Monthly equity return, Stocks/Sub-Sector allocation and Trade Summary), added from the Stockbit Portfolio reference. Its Buy/Sell actions open a local trade dialog without navigating to Workspace or changing a workspace ticket draft. Review/Back/confirmation, fees, balance checks and reactive account updates use the same trading engine.
- Executable demo limits become Done; other limits remain Open. One lot is 100 shares. Buy fee is 0.15%; sell fee is 0.25%. Reservations include buy fees. New buy fills update weighted cost including fees; sells update cash and realized P&L after fees. Seed holdings retain their supplied cost basis.
- Technical is a Classic Workspace panel, not a Screener tab. It follows the supplied Technical Final reference: timeframe pills, Buy/Sell summary card, SMA/EMA periods 5–200, indicator rows and details with Buy/Sell dialogs. Equal MA values have no signal label. ADX shows strength and ATR volatility.
- EZ Finder uses the reference's eight preset categories plus Custom. Category → preset/configuration → Screening Results → stock detail → Stock Order. Custom supports AND/OR; named analyses can be saved, reopened and removed. Stock detail shows last price/volume, a watchlist action for EZ Finder, and Continue to Stock Order.
- Candle follows the supplied reference's **five combined preview slots**, not five library patterns. The same 15 source patterns can be combined up to five candles. Each slot supports a custom/editable High/Open/Close/Low candle with pointer, keyboard and numeric inputs. Candle settings include price/volume and wick/tail rules.
- Graphic uses the reference's 12 visual patterns, single selection, Daily/Weekly/Monthly, lookback and search settings. Candle/Graphic results have no preset dropdown, Save Analysis, chart or Buy/Sell controls; stock detail is a separate dialog. Back preserves selections.

Technical values, previous-day volumes and pattern matches are deterministic presentation fixtures, not calculations from historical OHLC data. OHLC sequences and visual patterns select repeatable demo matches; they are not a recognition model. Quotes use the existing dated snapshot. No real brokerage or live market connection is added.

References supplied for this revision:

- [M-STOCK EZ Finder / Candle / Visual prototype](https://mstock-ez-finder-prototype.ismael-putra.chatgpt.site/): category/preset names, candle library and OHLC preview, visual patterns, settings and discovery/detail/order flows, including its latest flow-update and prototype-tabs behavior.
- [M-STOCK Technical Analysis — Final tab](https://m-stock-technical-analysis-as0i6i.v2.appdeploy.ai/): summary, MA/indicator layout and stock-level interactions. Adapted to the existing MAPS desktop typography, colors and shell; source-specific hardcoded BBCA values are not copied over the selected stock.
- [M-STOCK Corporate Action prototype](https://m-stock-corporate-action-prototype-i2ws24.v2.appdeploy.ai/): pill filters, category badges, summary/meta cards and detail dialogs adapted for Research Desk and financial statements. Its illustrative corporate-action events are not imported as real events.

## Uploaded fundamentals and financial statements

Research Desk now replaces the old sample article view with uploaded company data: Fundamental, Profil, Laporan keuangan, Corporate Action and Snapshot pasar. Search covers the union of 962 provider symbols. The trading universe uses the same workbook (911 priced stocks), so trading and Research show the same reference price. Research selection never changes the current ticket or another workspace tab. The Research desk workspace template also includes Fundamental and a statement entry widget.

- `fundamental-stocks data.xlsx`: 911 StockAnalysis fundamental snapshots. Ratios, TTM amounts, source URLs and retrieval dates are retained. ROE/yield/price-change fields contain fractional ratios despite percent-labelled headers; UI percentages multiply them by 100. TTM period-end dates were not supplied. The screener's IDR amounts may include the provider's currency conversion.
- `INDONESIA-CAPITAL-MARKET.xlsx`: 921 cached Google Finance market snapshots, supplemental sectors where supplied, and its Corporate Action sheet. These are export-time values, not a live feed. Corporate Action contains no populated schedules, so the UI shows an empty state instead of copying prototype events. Unrelated global-index/commodity sheets are not reclassified as company fundamentals.
- `STOCK-PROFILE.zip`: 911 company profiles, management names/titles, annual/quarterly income/balance/cashflow statements, source availability records and separate rounded web-TTM values. The ZIP profile supersedes the older rate-limited Yahoo Profile worksheet. All 785,400 numeric report values and 214,772 explicit null source positions reconcile to the ZIP's verification summary. Only 643 companies have numeric annual/quarterly reports; this is not complete reporting coverage for all companies.

Data is stored in `dist/data/fundamentals/`, one JSON file per company plus a compact search index. Only selected company files are fetched. Original spreadsheets and the 191 MB ZIP are not committed. `index.json` includes original-file SHA-256 hashes, coverage, original source notes and normalization notes. The `TRUE` ticker was serialized as a Boolean in the source workbook and is explicitly normalized to the ticker for PT Triniti Dinamik Tbk.

Statements preserve source dates, numeric decimal strings, units and financial currency. No USD/IDR conversion or annual/quarterly interpolation is performed. Real zeroes remain zeroes; null/missing cells show an em dash, with detail dialogs distinguishing an explicit source null from a missing position/period. Original-unit values are available by clicking a cell; millions scaling applies only to currency-unit rows, never EPS, shares or ratios. TTM web values keep their original rounded strings and are not treated as annual or quarterly statements. Fundamental reference prices and uploaded market prices are labelled separately from the existing trading snapshot.

Rebuild the static data from the unchanged source files with Python 3.11+ and read-only `openpyxl` support:

```sh
python tools/import-fundamentals.py --input-dir /path/to/supplied-files
node verify-fundamentals.cjs
```

The importer checks per-file statement counts, duplicate keys and numeric/null conflicts before writing output. Existing Classic layouts receive a once-only Fundamental panel migration; default full-width Technical becomes 8 columns with Fundamental in the rightmost 4. Custom geometry is preserved by using available space when necessary. Removing the panel intentionally does not cause it to reappear on every refresh.

This feature branch is for GitHub review only. Its automatic Vercel deployment is disabled in `vercel.json`; no deployment is part of this change. Main-branch hosting settings remain as they were.

## Stock universe and prices

Every price, change, volume, market cap and valuation ratio comes from `fundamental-stocks data.xlsx` (StockAnalysis.com, retrieved 12 Nov 2026 around 23:00 WIB). All 911 priced companies can be searched, watched and traded in the simulation. Previous close is derived from the reported change; open/high/low are not in the workbook and are estimated (flagged `ohlcEstimated`); trading value is price × volume. Simulated broker-flow views rank within the 150 most traded stocks so they stay fast. The workbook itself is not committed; rebuild the generated file with:

```sh
python3 tools/import-market-universe.py --input "/path/to/fundamental-stocks data.xlsx"
node verify-market-universe.cjs
```

## Global indices and commodities

The Markets IHSG panel, Global panel (Index and Commodities tabs) and the IHSG row in Market Overview use the `Indeks Global` and `Komoditas` sheets of `INDONESIA-CAPITAL-MARKET.xlsx` (GOOGLEFINANCE, updated 13 Nov 2026 around 20:05 WIB). Stock sheets in that workbook are deliberately not used. IHSG open, high, low, close, previous close and 52-week range are imported; its intraday path and earlier days are illustrative. Commodities are ETF proxies quoted in USD per ETF unit (for example GLD for gold, USO for WTI), not spot prices. Currencies, CPO, coal, nickel and the other local indices are not in the workbook and stay illustrative. Rebuild with:

```sh
python3 tools/import-global-markets.py --input "/path/to/INDONESIA-CAPITAL-MARKET.xlsx"
node verify-global-markets.cjs
```

## Company logos

Stock badges use the [Figma Stock Code collection](https://www.figma.com/design/QFmBdNigHPaaGdey0gbJ3L/MAPS-Studio?node-id=63-705). The local PNGs in `dist/assets/stocks/figma/` cover 908 of the 911 tickers in the bundled IDX snapshot. DKHH, ELIT, and ERAL use the existing local TradingView SVGs. Tickers without a matching asset, or images that fail to load, use the ticker monogram. The Figma manifest in `dist/figma-stock-icons.js` records the source node for each of the 976 exported tickers.

```sh
python3 tools/import-stock-logos.py --input "/path/to/TradingView_Indonesia_Logo_Emiten.csv"
node verify-stock-logos.cjs
```

## Shareholders and ownership network

Research → **Pemegang saham** shows holders of 1% or more from `kepemilikan_saham_20260227.csv` (KSEI format, snapshot 27 Feb 2026): an ownership network diagram, the composition by investor type and local/foreign split, and the holder table. The rest of the 100% is public or below 1%. Investors whose names match a listed issuer are linked by ticker. Their nodes open that stock, listed companies the stock owns are drawn with arrows (for example ASII → AUTO, AALI, UNTR), and clicking a holder shows its other holdings. Scroll to zoom, drag to pan or move nodes, double-click to reset. The data is in `dist/data/shareholders.json` and loads only when the tab opens. One source row (MAYA · Mayapada Karunia) has scripless + scrip ≠ total; the stated total is used and the row is listed in the file's notes. Broker Analysis' Shareholders Composition card uses the same data. Rebuild with:

```sh
python3 tools/import-shareholders.py --input "/path/to/kepemilikan_saham_20260227.csv"
node verify-shareholders.cjs
```

Research → **Fundamental** shows the nine source ratios, then **Key Stats** grouped as Valuasi, Profitabilitas, Pertumbuhan, Solvabilitas & likuiditas, Arus kas and Harga. Values marked FY are calculated from the latest annual report (for example margin = line ÷ total revenue, growth = latest FY vs prior FY), and rows that don't apply to a company (such as gross margin for banks) are hidden.

## Rearranging panels

- **Workspace:** drag a non-interactive area of a panel header (or its grip) onto another panel to insert it at that position, as in Markets. Panels shift in reading order while every existing width and height stays unchanged. Arrow keys on the grip move one position; Escape cancels a drag and Undo restores the prior arrangement. Resize behavior remains unchanged: neighbours stay fixed.
- **Markets:** drag a panel header (or its ⠿ grip, which also accepts arrow keys) onto another panel's slot. It is inserted there, the panels in between shift one place in order, and the second slot is always the wide one. The order is saved with the splitter sizes, and **Reset layout** restores the default.

## Fast Trade

Set the lot once, then buy or sell straight from a price ladder (`dist/fast-trade.js`). It opens from the ⚡ topbar button or **Fast Trade** in any stock's menu as a panel beside the workspace, is available as the **Fast Trade** workspace widget, and has a **mobile preview** (settings ⚙ → Pratinjau mobile) showing the same flow in a phone frame.

- Ladder columns: Beli · Lot bid · Harga · Lot offer · Jual. Price levels stay put while prices tick; **Ke Last Price** re-centres. The last price row is outlined and marked ▸.
- Flow: lot → click the Beli/Jual side of a level → inline confirmation (price, lot, estimated cost or proceeds) → sending → order marker on that level. Confirmation is on by default and can be turned off in settings.
- Markers show remaining lots and the order count (`5 ×2`), with an amber ring for a partial match. Click a marker for details (initial, matched and remaining lots), **Ubah order** (price and total lot) or **Withdraw**. On desktop a marker can be dragged to another price to amend it, and on mobile an order can be swiped left to withdraw. "+" next to a marker adds another order at that price.
- The dock can be resized by dragging its left edge (or arrow keys on the handle; double-click restores 392 px), and the ⤢ button expands it over the workspace (Esc restores). The width is remembered. When the panel is 640 px or wider, active orders and the running trade sit beside the ladder.
- **Withdraw All Buy / Sell** asks for confirmation with stock, side, order count and lots.
- States: missing lot, no shares to sell, insufficient trading limit (needed vs available), market closed (orders queued), loading skeleton, and two simulated conditions in settings: connection lost and market not accepting orders.
- Orders go to the same simulated account as the order ticket, so they appear in Order center and Portfolio. Colours follow the app: Buy red, Sell blue (`--ft-buy` / `--ft-sell` in `hub.css`). Market depth volumes are simulated.

## Stockbit-reference modules

Built from the Stockbit desktop mapping documents in `docs/references/`. Every value is deterministic demo data derived from the bundled snapshot; issuers in E-IPO, accounts in Stream/Chat and insider names are fictional. Nothing is sent anywhere.

- **Markets** — seven independent panels: live Running Trade (source picker, pause with held-trade count, filter with separate display and highlight thresholds), IHSG intraday with date navigation and market segments, Trending/Movers/Papan Khusus, Calendar, Global (units shown), Market Overview (sectors with members, indices) and Top Broker/Top Stock/Insider Activity.
- **Broker Analysis** — Broker Activity (broker picker with Local/BUMN/Foreign filter, multi-series cumulative net chart, Top Buy/Top Sell with Net/Gross) and Stock Activity (Broker Flow, Broker Summary gauge with its formula, Broker Distribution, Broker Daily Activity calendar and Daily/Weekly/Monthly table, shareholder composition, holding composition, number of shareholders, Stock Insider). All panels share one broker × stock × day cube and one filter model (period presets, Value/Volume, investor, market).
- **Watchlist** — groups (add, rename, delete with confirmation, favorite), virtual All Watchlist and Portfolio groups, per-group sort and pins, Simple/Complete display, stock search, right-click menu with Keystats, and a shared stock action menu used across modules.
- **Workspace** — Markets and broker panels are available as widgets; non-unique widgets can be duplicated; closing an untitled draft asks for a layout name (Skip/Save).
- **Screener → Rule Screener** — preset categories, Favorite/Saved, Create/Edit with Stock Universe (Index/Sectors/Watchlist references), Basic Ratio and Ratio VS Ratio rules (AND), a 15-group metric registry, stale-result warning, sortable results, Add Metrics and Add to Watchlist selection mode.
- **Stream** — Stream/News/Research, six categories, feed source filter including multi-watchlist, composer with comment policy, poll and target-price builders, reactions, votes, comments, predictions and AI-summary reports.
- **Chat** — conversations, requests, chat privacy, message lifecycle ticks, attachments, Clear/Delete/Block with confirmation and opt-in Auto-Share My Order.
- **E-IPO** — Ongoing/Upcoming/Past phases derived from milestone dates, timeline, prospectus entries, a simulated order that reserves demo cash, and underwriter ranking with per-listing returns and averages.

## Source map

- `dist/app.js`: application shell, market data presentation and simulated account workflows.
- `dist/widgets.js`: workspaces, independent panel stock search, drag and resize.
- `dist/portfolio-orders.js`: local Buy/Sell dialogs and direct order actions.
- `dist/technical.js`: stock-level Technical panel and detail interactions.
- `dist/fundamentals.js`: lazily loaded company data, Fundamental/statement widgets and Research Desk.
- `dist/data/fundamentals/`: normalized company source data and provenance manifest.
- `dist/discovery-data.js`: category and pattern data transcribed from the supplied reference.
- `dist/discovery.js`: EZ Finder, Candle and Graphic workflows.
- `dist/styles.css`: MASID Design System tokens, shared controls, Spoqa typography and responsive layout.
- `dist/market-data.js`: quote validation and activation.
- `dist/hub-core.js`: shared demo-data cube, SVG charts, view state and the shared stock action menu.
- `dist/markets.js`, `dist/broker-analysis.js`: Markets dashboard and Broker Analysis (also registered as widgets).
- `dist/watchlists.js`: watchlist groups, sorting, pins and Keystats.
- `dist/portfolio-performance.js`: Portfolio History, Performance and order detail.
- `dist/screener-rules.js`: Rule Screener metric registry, presets and builder.
- `dist/community.js`, `dist/eipo.js`: Stream, Chat and E-IPO.
- `dist/hub.css`: styles for the modules above.
- `docs/references/`: Stockbit desktop mapping documents used as the reference.
- `dist/market-universe.js`: generated list of all 911 priced stocks; the app's price reference.
- `dist/global-markets.js`: generated global indices (incl. IHSG) and ETF-proxy commodities.
- `dist/stock-logos.js` and `dist/assets/logos/`: generated ticker-to-logo map and the local TradingView SVGs.
- `dist/fast-trade.js`: Fast Trade price ladder (dock, workspace widget and mobile preview).
- `dist/shareholders.js` and `dist/data/shareholders.json`: Research shareholder tab, ownership network and the generated ≥1% holder data.
- `dist/market-snapshot.js`: older dated Yahoo Finance snapshot for the original 40 sample stocks, now overridden by the universe.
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
node verify-fundamentals.cjs
node verify-demo-e2e.cjs
node verify-fundamental-e2e.cjs
```

The browser test requires Playwright and installed Google Chrome. It covers empty workspace creation, three independent tab stocks/drafts, Multi Chart/Multi Orderbook persistence, Technical details, local Portfolio trading, order labels/direct actions/status filters, reference discovery categories/presets/custom rules, saved analysis, five-slot OHLC editing, graphic settings, fresh-session symbol preservation and themes. Screenshots go to ignored `test-results/`. Geometry, market snapshot, trading engine and session-boundary checks remain separate.

The fundamental checks reconcile every company file and verify currencies, precision, real zeroes, missing-data handling and percentages. Its browser test covers loading/retry, Classic positioning/migration, company/profile search, Research isolation, annual/quarterly reports, raw-value dialogs, USD reporting, unscaled share counts, missing reports, rounded TTM-only data, Corporate Action empty states, Research workspace entry widgets and both themes.

## Team workflow

1. Clone the repository and create a short-lived feature branch.
2. Make a focused change and run the relevant checks.
3. Push the branch and open a pull request with a short description and a screenshot for visual changes.
4. Review the Vercel preview, then merge into the production branch after review.

Repository write access is managed by the repository owner. Workspaces, notes, sample orders and appearance preferences are stored in each browser; they are not shared or synchronized between collaborators.

## Vercel

Import this repository as a Vercel project. Use Framework Preset **Other**, repository root as Root Directory, no Build or Install Command, and `dist` as Output Directory. `vercel.json` declares these settings. No environment variables are required for this prototype. Once the Git integration is connected, review the configured production branch and preview deployments in Vercel.

## Design and data boundaries

Use the [MASID Design System page](https://www.figma.com/design/QFmBdNigHPaaGdey0gbJ3L/MAPS-Studio?node-id=396-5091) for MAPS Desktop. Primary actions use orange `#F58220` and secondary actions use navy `#043B72`. Use Spoqa Han Sans Neo, the bundled Lucide icons and the original MAPS artwork. Buttons use an 8px radius and cards use a 12px radius. MAPS Desktop uses red for stock gains and blue for losses in both themes.

The bundled Yahoo Finance quotes were retrieved through Firecrawl on 12 November 2026. Market timestamps are from 11 November 2026, with a reported source delay of 10 minutes. This is a dated snapshot, not a live feed. Unavailable fields display an em dash. Charts, orderbook depth, transaction tape, account data and order execution remain simulated. No real orders or financial account connection are implemented.

Do not add credentials to client files or commit environment files. `.openai/hosting.json` belongs to the existing Sites publication and is not required by Vercel.

News shows related-stock tags in both the list and article view. Click a ticker to filter demo articles, or search by code. General stories without a specific issuer show Market-wide. Ticker associations are illustrative metadata for fictional articles, not real issuer announcements.

### Workspace TradingView charts

Workspace Price chart panels use the official TradingView Advanced Chart Widget. MAPS header stock selection maps to `IDX:<ticker>` and is the only symbol selector, so the chart stays aligned with its panel. Daily, weekly and monthly candle buttons recreate only that chart; native TradingView indicators and drawing tools remain available. Dark/light theme, panel resize, maximize and multiple chart panels are supported. Other app charts retain their existing implementation.

IDX widget data is **end-of-day (EOD)**, not real-time intraday data. Chart quotes come from TradingView and are separate from MAPS simulated quotes, account balances and orders. Availability is controlled by TradingView; unsupported instruments are reported by the hosted widget. The widget is an external embed, not a broker connection, and does not submit orders. TradingView branding and its native link remain inside the hosted chart; MAPS does not add a second attribution footer.

The embed script is inserted asynchronously after rendering. Supported browsers use state-preserving `moveBefore` when the app redraws, retaining the iframe and in-widget analysis during unrelated changes, resize and maximize. Older browsers may reload the iframe on an app redraw. Symbol, interval or theme changes intentionally recreate it. Chart toolbar changes inside TradingView are not synchronized back to MAPS or saved in workspace snapshots; the MAPS header symbol/interval and workspace geometry remain persisted. A blocked embed shows Retry chart and Open on TradingView rather than simulated replacement data.

References: [official embed integration](https://www.tradingview.com/widget-docs/tutorials/iframe/build-page/widget-integration/), [IDX EOD availability](https://www.tradingview.com/widget-docs/markets/asia-pacific/). Test with `node verify-tradingview-e2e.cjs` (deterministic external-script fixture) and separately smoke-check the real hosted widget.

### Login branding reference

The left login panel follows [MERP Alternative 1](https://merp-masi-login.masi-8874.chatgpt.site/?lang=en). `dist/login-globe.js` ports that site's original seeded particle/orbit renderer, with mount/unmount cleanup for MAPS navigation. MAPS branding, Spoqa, the 70/30 desktop split and the entire right login panel are retained. Reduced motion renders a static globe; hidden documents pause animation. Visual evidence and scope are recorded in `design-qa.md`.

## Watchlist and issuer details

Watchlist appears above Workspace. Stock links open the issuer detail route with twelve tabs and contextual market panels while preserving workspace drafts. See [Watchlist/stock detail](docs/watchlist-stock-detail.md). Run `npm run test:stock-detail` for the dedicated browser suite; the latest manual verification and automated-run limitations are recorded in `design-qa.md`.

### Confidential prototype login

Login with User ID expands the existing right panel. QR is decorative and cannot sign in. Account hints and autofill have been removed. User ID is case-sensitive. Password verification happens on the server; browser flags cannot grant access. Signed HttpOnly/SameSite cookies expire after eight hours. Application JavaScript and data require authentication, including direct URLs.

The preview server provides the demo Buy and Sell fee rates at sign-in. To change them locally, set `MAPS_DEMO_BUY_FEE_RATE` and `MAPS_DEMO_SELL_FEE_RATE` as decimal fractions in `.env.local` and restart the server. The demo account has no separate trading limit.

The local preview loads ignored `.env.local` settings. Run `node tools/setup-local-auth.cjs` with `MAPS_SETUP_PASSWORD` supplied in the environment to configure a new local checkout. Start with `node tools/serve.cjs`. `node tools/build.cjs` checks the client bundle and server gate. `node verify-auth.cjs` tests the server policy; `node verify-user-id-login-e2e.cjs` exercises login, QR denial, private assets, logout and retained workspaces.

Before deploying to the existing **maps-desktop.vercel.app** project, set these private Vercel environment variables for Production (and Preview if used): `MAPS_LOGIN_USER=DEMO`, `MAPS_LOGIN_PASSWORD` to the agreed password, and `MAPS_SESSION_SECRET` to a fresh random value of at least 32 characters. Generate the secret in your own trusted environment; never put it in client code or Git. Without the password/secret, the gate denies access rather than falling back to demo login. Deploy the new commit to activate protection; earlier deployments remain unchanged. Auto-deployment settings and the existing domain are preserved.

The gate includes per-instance attempt throttling. This shared-account prototype gate has no individual user management or distributed login-attempt store; use a managed identity provider for those requirements.
