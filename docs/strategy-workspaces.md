# Strategy workspace templates

The workspace picker now has 11 editable templates: the six existing desks plus Scalper Grid, Scalper Focus, Scalper Fast Order, Swing Multi Chart and Swing Dual Focus. The reference is [Ajaib's workspace template article](https://ajaib.co.id/belajar/fitur-update/template-layout-ajaib-terminal-swing-scalping); the layouts use MAPS styling and its simulated trading engine.

The + control immediately opens a numbered New tab containing the template gallery and a Create workspace button. The orange tab dot appears only on the active New tab, never on named workspace/template tabs. New tabs preserve the current workspace and do not ask for a name. Create workspace opens an empty canvas in that same tab, with Add widget available in the header and canvas. Selecting a template instead fills that tab and uses the template name without a naming dialog. The new-tab dot disappears when a template is chosen or the custom workspace is saved/renamed.

The new-tab picker and Browse gallery share search, All/Templates/Saved filters and Standard/Scalping/Swing style filters. Unfinished picker tabs are not listed as saved workspaces. Template previews scale to include every panel. An unchanged template can be switched freely; a clean open draft of that template is reused when opening from Browse.

Workspace search sits in the header action row, immediately left of Create workspace on a new tab or New workspace in Browse. It remains beside the action on narrow screens without overflowing. Library tabs and trading-style filters stay below the header.

After edits, adding/removing widgets, or moving/resizing panels, switching to another template offers Cancel, Exit without saving, or Save workspace. The Save field is prefilled with the current template/workspace name and is editable. Saving records a named snapshot before continuing; Exit without saving discards edits and restores the last clean workspace state. Switching away from or closing an edited template tab uses the same protection. Explicit Save on a template also allows editing its default name.

| Template | Panels and behavior |
| --- | --- |
| Scalper Grid | Linked chart, stock tape and orderbook for one stock, shared order center and market tape. |
| Scalper Focus | Large orderbook, stock tape and chart sharing one stock, with a separate market tape. |
| Scalper Fast Order | Linked chart, orderbook, stock tape and embedded Buy/Sell form, market tape and order center. |
| Swing Multi Chart | Four chart/orderbook pairs, with independent stock selection, with market tape below. |
| Swing Dual Focus | Two large chart/orderbook pairs, with independent stock selection, with Buy/Sell access on each book. |

Classic uses all-stocks Running Trade and independent stock selection in every chart, orderbook, ticket and analysis panel, starting with ADRO and BBCA. It has no shared focus selector or default Order Center. See [Classic dual-stock focus](classic-dual-stock-focus.md). Other single-stock desks use setup **A**, starting with **AADI** in every stock-dependent panel. Changing a stock in any panel, global search or watchlist updates that whole setup. There is no unlink action within a single-stock desk. Account-wide lists (watchlist, orders and market tape) retain their own scope.

Group letters are internal and are not displayed. Multi-chart and Multi-orderbook use independent panels. Swing Multi Chart uses four chart/orderbook pairs A–D; Swing Dual Focus uses two pairs A/B. Changing one group leaves the other groups and workspace tabs unchanged. Defaults use a deterministic sample blue-chip pool rather than random stocks per widget.

Orderbook Buy/Sell opens an isolated stock-specific form. Price clicks fill a matching embedded ticket or open a separate form if there is no matching ticket. If changing a setup would replace an unsent ticket, all panels wait for confirmation and cancellation retains the entire old setup.

Market running trade is explicitly illustrative and has no live connection. It supports stock/action filtering, symbol selection and price-to-order actions. It does not claim real-time execution or market data.

Selected stocks, layout geometry, filters and snapshots stay in this browser across reloads and fresh sessions. Unsent ticket drafts survive same-session reloads. Old independent single-stock layouts migrate once to linked A/AADI without moving or deleting widgets. Later selected stocks are retained. Restore uses the saved snapshot symbols; Reset creates fresh sample defaults.

Validation: `node --run test` and `node --run test:e2e` (installed Chrome and Playwright required). `verify-stock-selectors-e2e.cjs` covers all 11 populated templates, setup synchronization, comparison-group isolation, migration, saved/legacy/fresh-session preservation, ticket guards and symbol-correct order routing. `verify-strategy-e2e.cjs` covers gallery filters, strategy geometry, save/restore/duplication, simulated fills, market tape and themes.
