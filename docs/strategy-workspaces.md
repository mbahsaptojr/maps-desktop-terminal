# Strategy workspace templates

The workspace picker now has 11 editable templates: the six existing desks plus Scalper Grid, Scalper Focus, Scalper Fast Order, Swing Multi Chart and Swing Dual Focus. The reference is [Ajaib's workspace template article](https://ajaib.co.id/belajar/fitur-update/template-layout-ajaib-terminal-swing-scalping); the layouts use MAPS styling and its simulated trading engine.

The empty-workspace picker and Browse gallery share search, All/Templates/Saved filters and Standard/Scalping/Swing style filters. Template previews scale to include every panel. New workspace still asks for a name only. Selecting a template in Browse carries that choice through the naming dialog into a new workspace.

| Template | Panels and behavior |
| --- | --- |
| Scalper Grid | Linked chart, stock tape and orderbook, shared order center and market tape. |
| Scalper Focus | Large orderbook, stock tape and chart for one setup, with a separate market tape. |
| Scalper Fast Order | Linked chart, orderbook, stock tape and embedded Buy/Sell form, market tape and order center. |
| Swing Multi Chart | Four chart/orderbook pairs, independently linked as A/B/C/D, with market tape below. |
| Swing Dual Focus | Two large chart/orderbook pairs, linked as A/B, with Buy/Sell access on each book. |

Every stock-dependent panel starts empty. Same-letter panels share a symbol; changing one setup leaves all other setups and workspace tabs unchanged. Setup chips focus the destination for global search and market-tape stock selections. The link button can detach an individual panel; relinking joins its original setup. Multi-chart and Multi-orderbook retain individually independent panels.

All 11 templates use the same stock selector row above their panels: template name followed by lettered stock buttons. Click a button to open stock search, including when a stock is already selected. Standard workspaces expose their shared stock as A; comparison workspaces expose one button per independent panel. Detached panels remain independently selectable. The row reflects existing panel selections without changing saved layout geometry or linking. Panel header search remains available as a shortcut.

Orderbook Buy/Sell opens a stock-specific modal without changing a workspace draft. Clicking a price fills a matching embedded ticket; if no matching ticket exists it opens a separate Buy draft with that symbol and price. A ticket added later follows the active setup. Unsent ticket changes require the existing switch confirmation, which now preserves both the destination setup and clicked price. Execution, reservations, fees, Amend, Withdraw and Portfolio updates use the existing engine.

Market running trade is explicitly illustrative and has no live connection. It supports stock/action filtering, symbol selection and price-to-order actions. It does not claim real-time execution or market data.

Layout geometry, setup associations, filters, drafts and saved snapshots remain browser-local. Same-session reload restores per-panel stock selections. A fresh browser session restores layouts with empty stock panels. Group metadata is versioned so old layouts keep their prior linking behavior. No deployment is included; this feature branch is excluded from automatic deployment.

Validation: `node --run test` and `node --run test:e2e` (installed Chrome and Playwright required). `verify-strategy-e2e.cjs` covers all new layouts, template navigation, empty states, group isolation/relinking, symbol and price routing, Buy/Sell fills, draft guards, market filters, geometry/save/restore/duplicate, session boundaries and responsive themes. Review screenshots are in `docs/review/strategy-*.png`.

Shared selector regression coverage: `node verify-stock-selectors-e2e.cjs` checks all 11 template selectors, replacement, independent symbols, keyboard search, draft protection, geometry/session preservation and responsive rendering.
