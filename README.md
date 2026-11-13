# MAPS Desktop Studio

Desktop trading design prototype prepared by MASI PMO Teams.

## Run locally

The application is static HTML, CSS and JavaScript. No package installation or build is required. From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173. Use Node.js 18 or later for the checks and data importer.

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
```

Review changes in a browser as well. Check panel movement and resizing without shifting neighbors, independent stock selection, unsent ticket confirmation, search keyboard controls, fixed header and running-stock footer, fullscreen charts, and both themes.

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
