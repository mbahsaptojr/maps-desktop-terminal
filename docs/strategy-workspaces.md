# Strategy workspace templates

The workspace picker now has 11 editable templates: the six existing desks plus Scalper Grid, Scalper Focus, Scalper Fast Order, Swing Multi Chart and Swing Dual Focus. The reference is [Ajaib's workspace template article](https://ajaib.co.id/belajar/fitur-update/template-layout-ajaib-terminal-swing-scalping); the layouts use MAPS styling and its simulated trading engine.

The empty-workspace picker and Browse gallery share search, All/Templates/Saved filters and Standard/Scalping/Swing style filters. Template previews scale to include every panel. Selecting a template opens it immediately using its template name, with no naming dialog. An unchanged template can be switched freely; a clean open draft of that template is reused. Manual New workspace remains available for a named custom canvas.

After edits, adding/removing widgets, or moving/resizing panels, switching to another template offers Save & continue, Keep draft & continue, or Cancel. The Save field is prefilled with the current template/workspace name and is editable. Saving records a named snapshot before continuing; keeping a draft preserves the changes locally without forcing a name. Switching away from or closing an edited template tab uses the same protection. Explicit Save on a template also allows editing its default name.

| Template | Panels and behavior |
| --- | --- |
| Scalper Grid | Independent chart, stock tape and orderbook, shared order center and market tape. |
| Scalper Focus | Large orderbook, stock tape and chart with independent stock selection, with a separate market tape. |
| Scalper Fast Order | Linked chart, orderbook, stock tape and embedded Buy/Sell form, market tape and order center. |
| Swing Multi Chart | Four chart/orderbook pairs, with independent stock selection, with market tape below. |
| Swing Dual Focus | Two large chart/orderbook pairs, with independent stock selection, with Buy/Sell access on each book. |

Single-stock desks use setup **A**, starting with **BMRI** in every stock-dependent panel. Changing a stock in any panel, global search or watchlist updates that whole setup. There is no unlink action within a single-stock desk. Account-wide lists (watchlist, orders and market tape) retain their own scope.

Multi-chart and Multi-orderbook use separate lettered panels. Swing Multi Chart uses four chart/orderbook pairs A–D; Swing Dual Focus uses two pairs A/B. Changing one group leaves the other groups and workspace tabs unchanged. Defaults use a deterministic sample blue-chip pool rather than random stocks per widget.

Orderbook Buy/Sell opens an isolated stock-specific form. Price clicks fill a matching embedded ticket or open a separate form if there is no matching ticket. If changing a setup would replace an unsent ticket, all panels wait for confirmation and cancellation retains the entire old setup.

Market running trade is explicitly illustrative and has no live connection. It supports stock/action filtering, symbol selection and price-to-order actions. It does not claim real-time execution or market data.

Selected stocks, layout geometry, filters and snapshots stay in this browser across reloads and fresh sessions. Unsent ticket drafts survive same-session reloads. Old independent single-stock layouts migrate once to linked A/BMRI without moving or deleting widgets. Later selected stocks are retained. Restore uses the saved snapshot symbols; Reset creates fresh sample defaults.

Validation: `node --run test` and `node --run test:e2e` (installed Chrome and Playwright required). `verify-stock-selectors-e2e.cjs` covers all 11 populated templates, setup synchronization, comparison-group isolation, migration, saved/legacy/fresh-session preservation, ticket guards and symbol-correct order routing. `verify-strategy-e2e.cjs` covers gallery filters, strategy geometry, save/restore/duplication, simulated fills, market tape and themes.
