# Strategy workspace templates

The workspace picker now has 11 editable templates: the six existing desks plus Scalper Grid, Scalper Focus, Scalper Fast Order, Swing Multi Chart and Swing Dual Focus. The reference is [Ajaib's workspace template article](https://ajaib.co.id/belajar/fitur-update/template-layout-ajaib-terminal-swing-scalping); the layouts use MAPS styling and its simulated trading engine.

The + control immediately opens a numbered New tab containing the template gallery and a Create workspace button. The orange tab dot appears only on the active New tab, never on named workspace/template tabs. New tabs preserve the current workspace and do not ask for a name. Create workspace opens an empty canvas in that same tab, with Add widget available in the header and canvas. Selecting a template instead fills that tab and uses the template name without a naming dialog. The new-tab dot disappears when a template is chosen or the custom workspace is saved/renamed.

The new-tab picker and Browse gallery share search, All/Templates/Saved filters and Standard/Scalping/Swing style filters. Unfinished picker tabs are not listed as saved workspaces. Template previews scale to include every panel. An unchanged template can be switched freely; a clean open draft of that template is reused when opening from Browse.

Workspace search sits in the header action row, immediately left of Create workspace on a new tab or New workspace in Browse. It remains beside the action on narrow screens without overflowing. Library tabs and trading-style filters stay below the header.

After edits, adding/removing widgets, or moving/resizing panels, switching to another template offers Cancel, Exit without saving, or Save workspace. The Save field is prefilled with the current template/workspace name and is editable. Saving records a named snapshot before continuing; Exit without saving discards edits and restores the last clean workspace state. Switching away from or closing an edited template tab uses the same protection. Explicit Save on a template also allows editing its default name.

| Template | Panels and behavior |
| --- | --- |
| Scalper Grid | Independent chart, stock tape and orderbook, shared order center and market tape. |
| Scalper Focus | Large orderbook, stock tape and chart with independent stock selection, with a separate market tape. |
| Scalper Fast Order | Linked chart, orderbook, stock tape and embedded Buy/Sell form, market tape and order center. |
| Swing Multi Chart | Four chart/orderbook pairs, with independent stock selection, with market tape below. |
| Swing Dual Focus | Two large chart/orderbook pairs, with independent stock selection, with Buy/Sell access on each book. |

Every stock-dependent panel is independent and opens with a stock from a shuffled demo blue-chip pool: BBCA, BBRI, BMRI, BBNI, TLKM, ASII, UNTR, ICBP, INDF and KLBF. These are prototype defaults, not a recommendation or a current index-constituent list. Defaults prefer different stocks within each workspace and fill only missing or invalid selections. Existing user-selected symbols are retained, including symbols outside this pool.

There are no A/B/C/D groups, setup-selector rows or link controls. Change a stock in the panel header. Global search and watchlist actions target the last focused stock panel. Other panels and workspace tabs remain unchanged. A Buy/Sell ticket keeps its own symbol and draft even when another panel changes stock.

Orderbook Buy/Sell opens an isolated stock-specific form. Clicking a book price fills the embedded ticket only when it already uses that stock; otherwise it opens a separate form. Changing the ticket symbol with an unsent draft asks for confirmation. No default stock assignment submits an order.

Market running trade is explicitly illustrative and has no live connection. It supports stock/action filtering, symbol selection and price-to-order actions. It does not claim real-time execution or market data.

Selected stocks, layout geometry, filters and snapshots stay in this browser across reloads and fresh sessions. Unsent ticket drafts survive same-session reloads. Existing letter-group metadata is removed without deleting layouts or moving panels. Restore uses the saved snapshot symbols; Reset creates fresh sample defaults.

Validation: `node --run test` and `node --run test:e2e` (installed Chrome and Playwright required). `verify-stock-selectors-e2e.cjs` covers all 11 populated templates, independent symbol changes, migration, saved/legacy/fresh-session preservation, ticket guards and symbol-correct order routing. `verify-strategy-e2e.cjs` covers gallery filters, strategy geometry, save/restore/duplication, simulated fills, market tape and themes.
