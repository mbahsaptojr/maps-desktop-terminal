# Watchlist and stock detail

Watchlist sits above Workspace in the main navigation. It combines a saved-list sidebar, selected issuer header, twelve detail tabs, an account panel and two market panels. It follows the user-supplied Stockbit screenshot and Ajaib Watchlist observation document, with MAPS colors, Spoqa, Lucide and existing components. The signed-in Ajaib page was inspected on 17 November 2026, including Chart, the ordered detail tabs, Broker Summary, account tabs and the two right panel tab groups.

## Navigation

Display-symbol clicks in watchlists (including workspace watchlist widgets), Markets/shared stock cells, global search, ticker, portfolio positions/orders/history, news tags, screener results and Fast Trade headers open `#watchlist/TICKER`. Context menus remain available via right-click on shared stock rows. Stock-selection controls in widgets/Broker continue selecting their local panel stock. Explicit Buy/Sell, research and broker actions retain their stated purpose.

The detail page has its own selected issuer and interval. It does not change workspace stocks, geometry, snapshots or unsent ticket fields. Refresh restores the issuer; the last viewed issuer is stored locally. A signed-out deep link resumes at the requested issuer after demo sign-in. Browser Back/Forward supports the detail route. Sidebar list management reuses the existing persisted watchlist store.

## Panels and sources

- Detail tabs: Chart, Broker Summary, Order Queue, Done Details, Insider, News, Profile, Corp Action, Key Stats, Analysis, Financial, Seasonality.
- Market panel: Orderbook, Order Queue, Done Details, Trade Book.
- Activity panel: Running Trade, Broker Summary, Broker Flow, Broker Distribution, Inventory Analysis.
- Account: Assets, Orders, History; account-wide information, not a filter to the selected stock.
- Chart uses the official hosted TradingView Advanced Chart with IDX EOD data and daily/weekly/monthly intervals. Its frame remains parked while other detail tabs are open. Hosted chart data differs from the simulated quote stream.
- Profile, Key Stats, financial reports and corporate actions reuse available uploaded fundamentals. Missing source information shows its loading/error/empty state. Report filters/search are local to this page and do not mark a workspace dirty.
- News is filtered to the issuer using existing fictional article tags. Technical analysis and seasonality use the existing illustrative price series. Seasonality is explicitly labeled as a sample, not actual historical returns.
- Broker panels reuse the deterministic broker cube. Inventory Analysis displays cumulative net lots from a zero baseline in the selected sample window; it is not actual broker holdings.
- Queue IDs, matched counterparties, orderbook depth and running trade are illustrative. No live exchange entitlement or authentication is added.
- Buy/Sell and selected depth prices enter the existing simulated order review flow. They do not submit orders until the user confirms in the prototype.

## Verification

Browser checks cover all twelve detail tabs, the four market tabs, five activity tabs, financial statement/frequency changes, code selection, route refresh, simulated Buy review/back, and navigation back to Workspace with unchanged geometry and draft lot. Static workspace geometry and trading settlement suites pass. Desktop/tablet/narrow-screen checks confirm contained horizontal overflow. Chart-provider console messages are separate from app runtime errors.

Workspace panel headers split their existing stock selector: click the logo/ticker to open issuer details, or the adjacent chevron to choose another stock for that widget. These are separate keyboard-focusable buttons; picker restoration retains both controls.

Header refinement: Buy/Sell actions live in the issuer header with wider targets; the duplicated actions under Running Trade are removed. The Watchlist control is filled when the issuer belongs to any custom watchlist. The issuer ticker opens the shared panel stock picker, including recent searches, clearing, keyboard selection and Escape; issuer changes remain independent of Workspace drafts.

Default landing: opening the app root while signed in, or completing ordinary demo login, opens Watchlist with the last valid issuer (BBCA on first use). Explicit issuer links and Learning Center login continuations retain their destination.

Tab-strip navigation arrows are hidden when all labels fit. In an overflowing strip, only directions with hidden tabs show an arrow; touchpad, touch and keyboard tab navigation remain available.

Issuer identity layout: stock picker with adjacent chevron, existing Markets demo board tags and Watchlist membership action in one row; company name below. Membership fills only the star and orange text, with no filled button surface. Board badges reuse Markets membership/values and remain illustrative metadata, not official eligibility. Tab headers have the same 12 px side inset as Watchlist.

Sidebar: MAPS logo is 54 px wide (42 px on narrow screens) and fully contained. Hover/focus replaces it with a collapse/expand icon; clicking toggles a persistent compact 56 px sidebar with the original M mark and icon-only navigation. Menu names remain in accessible labels and tooltips. Toggling changes the shell in place without rebuilding charts or clearing drafts.

Single-issuer Watchlist dialogs allow both adding and removing membership. Checked lists remain editable; Save changes reconciles each custom list, including removing from all lists. Cancel leaves membership unchanged. Multi-stock bulk add retains its additive behavior. The issuer header no longer shows the Simulated Quote badge; the global simulated-session indicator and tape disclosures remain.

The issuer logo sits separately to the left and is vertically centered across the code/chevron row and company-name row. The shared picker retains its behavior; its duplicate internal logo is hidden only in this header.

Final placement: a separate search chevron is at the far left, followed by the vertically centered logo, then ticker/company block; metadata and Watchlist follow the ticker. Both the leading chevron and ticker open the shared issuer picker.

Latest interaction revision (local): Watchlist header has no separate chevron; click its ticker to open issuer search. All Workspace and Markets widget header tickers use one shared stock-picker trigger (logo, code and chevron) and select the stock within that panel. These header controls do not navigate to Watchlist. Ordinary stock links in tables/news retain detail navigation.

Corporate Action and Seasonality local update: empty detail surfaces center their message in the available body. Corporate actions use a single horizontal chip strip and per-event table cards; there are no events in the current uploaded files, so the default remains empty and an explicit sample preview demonstrates populated categories. The preview is labeled as sample events and resets when the issuer changes. Seasonality uses a monthly heatmap, 4–10 year chips, compounded annual returns and positive-return probability. All returns come from the existing illustrative series, future months are unavailable, and the current year is labeled YTD. Positive/negative colors follow MAPS red/blue rather than the source green/red. Horizontal and vertical scrolling stay within the table.

Level-two filters share one chip treatment across Markets categories, corporate actions, seasonality, financial report type/frequency and news filters: pill outline idle, neutral filled selected, 28 px minimum height, 11 px Spoqa Medium, 6 px gap and one scrollable row. Level-one underline navigation is unchanged. Seasonality defaults to four years. Markets drag hover and lifted outlines use 0.5 px; keyboard focus retains its visible focus treatment.

## Local panel resizing and sticky table headings

The five-card Watchlist layout has exactly four desktop separators: left column width, center/right width, chart/account row height, and orderbook/running-trade row height. The two horizontal boundaries work independently. Only the native resize cursor appears, including on hover. Dragging adjusts only panel proportions, without adding/removing cards or rebuilding the chart. Widths and both independent row ratios persist under `maps-detail-layout-v1`. Minimum column widths and row heights prevent panels collapsing. Arrow keys adjust 20 px, Shift+arrows 50 px; Escape cancels an active drag and double-click resets sizes. At 980 px or below the existing responsive layout is used and the resize handles are hidden.

Orderbook summary and panel tabs remain outside the scrolling depth rows; column headings stick within the depth table. Financial, Broker, queues, trade tables and account tables also use sticky column headings within their scrolling area. Live orderbook/tape refreshes preserve table scroll position.

Resize handle visual refinement: no persistent grip/dot icon is rendered. The boundary hit area stays available, while the directional arrow thumb appears only on hover, keyboard focus or active drag.

Final resize affordance: no dots, thumb, or arrow icons are rendered, including on hover. The invisible boundary uses the native row/column resize cursor; keyboard focus retains an outline. Dragging, saved proportions and keyboard resizing are unchanged.

Independent right-column resizing (local): dragging the Orderbook–Running Trade boundary changes only the right-column heights. Chart and account heights stay fixed; dragging their boundary likewise leaves the right column fixed. Existing saved layouts migrate their original row ratio to both columns until each is adjusted. All five cards remain.
