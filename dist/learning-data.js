'use strict';
// Local tutorial catalogue. Routes, preparation and expected actions live here,
// independently of the walkthrough engine. Preparation only opens existing UI.
(() => {
  const categories = [
    ['getting-started', 'Getting Started', 'compass', 'Find your way around MAPS and understand its demo data.'],
    ['workspace', 'Workspace & Widgets', 'panels-top-left', 'Build a workspace and explore linked and independent stock panels.'],
    ['portfolio', 'Portfolio', 'briefcase-business', 'Review assets, allocation, history and performance.'],
    ['trading', 'Trading & Orders', 'arrow-left-right', 'Prepare simulated trades and manage their lifecycle.'],
    ['market', 'Market & Research', 'chart-no-axes-combined', 'Explore markets, companies, news and investor discussions.'],
    ['tools', 'Screener & Tools', 'list-filter', 'Screen stocks and manage local preferences and alerts.']
  ].map(([id, title, icon, description]) => ({ id, title, icon, description }));
  const ref = { workspace:'guide-workspaces-and-widgets', workflow:'guide-explore-analyze-trade-review', data:'guide-data-and-calculation-assumptions', orders:'guide-order-behavior', coverage:'guide-prototype-coverage', keys:'guide-keyboard-shortcuts', boundary:'guide-delivery-boundary', design:'guide-design-authority' };
  const click = selector => ({ event:'click', selector });
  const change = selector => ({ event:'change', selector });
  const input = selector => ({ event:'input', selector });
  const tab = selector => ({ click:selector, unless:selector + '.active, ' + selector + '[aria-selected="true"]' });
  const s = (title, text, target, expected, extra = {}) => ({ title, text, target, expected, ...extra });
  const t = (id, category, title, description, page, reference, steps) => ({ id, category, title, description, page, reference:ref[reference], steps });
  const tutorials = [
    t('orientation', 'getting-started', 'Navigate MAPS Desktop', 'Navigation, stock search, demo data and keyboard access.', 'trading', 'keys', [
      s('Your navigation', 'Use the main sidebar to move between features. Workspace tabs keep their own panels and unsent ticket drafts.', '.rail-nav'),
      s('Find a stock', 'Open the global stock search, or use Ctrl / Command K. Search by ticker or company name.', '[data-action="search"]', click('[data-action="search"]')),
      s('Search results', 'Type a ticker or company name. Click a result, or use the arrow keys and Enter to select it. Press Escape to close the search.', '#symbol-search', { event:'maps-global-stock-selected', selector:'[data-global-search-slot]' }, { prepare:[{ action:'search' }], keepTargetFocus:true }),
      s('Data sources', 'Open the source information to distinguish a dated snapshot from simulated values. Missing source fields display a dash.', '[data-action="market-data"]', click('[data-action="market-data"]'), { closeDialog:true, reference:ref.data }),
      s('Simulated live display', 'The live control animates demo quotes; it is not an exchange feed. You can pause it without placing an order.', '[data-live-toggle]', click('[data-live-toggle]'), { closeDialog:true, reference:ref.boundary }),
      s('Keep learning', 'Use Learning Center above Settings whenever you need a walkthrough or the original Reference & Help documentation.', '[data-action="docs"]')
    ]),
    t('workflow', 'getting-started', 'Explore → analyze → trade → review', 'Follow the existing workflow across Workspace, Research and Portfolio.', 'trading', 'workflow', [
      s('Explore a workspace', 'Single-stock desks share a stock across their setup. Comparison layouts keep independent panels or groups; select a stock before interpreting a chart or preparing an order.', '[data-wm-search]', click('[data-wm-search]')),
      s('Analyze the company', 'Research combines fundamentals, ownership, profile, financial reports, corporate actions and market snapshots.', '.research-filters', null, { page:'research', research:'Fundamental' }),
      s('Prepare a trade', 'Stock Buy / Sell opens the actual demo order ticket. Review price, lots, fees and available funds before submitting.', '[data-action="portfolio-buy"]', click('[data-action="portfolio-buy"]'), { page:'portfolio', prepare:[tab('[data-portfolio-tab="My Portfolio"]')] }),
      s('Review results', 'Orders & history shows the simulated order lifecycle. Executions update stock positions and cash; open orders reserve buying power.', '[data-portfolio-tab="Orders & history"]', click('[data-portfolio-tab="Orders & history"]'), { page:'portfolio', closeDialog:true }),
      s('Review performance', 'Performance presents an illustrative account series and stock allocation. It is not a calculated investment return.', '[data-portfolio-tab="Performance"]', click('[data-portfolio-tab="Performance"]'), { page:'portfolio' })
    ]),
    t('workspaces', 'workspace', 'Manage workspaces and widgets', 'Templates, linked and comparison stock setups, editing, saving and layout controls.', 'trading', 'workspace', [
      s('Open workspaces', 'Switch between open tabs without merging their panel stocks or ticket drafts. Drag tabs to reorder them; closing a tab keeps its workspace in the library.', '.workspace-tabs'),
      s('Browse templates', 'Browse workspaces opens saved layouts and templates. Opening a template is immediate; a new workspace is named when you Save.', '[data-wm-action="library"]', click('[data-wm-action="library"]')),
      s('Choose a starting point', 'Open a saved workspace, choose a template, or use Create workspace for an empty canvas. This is your real local workspace, so choose only if you want to change it.', '[data-wm-template], [data-wm-open], [data-wm-action="create-canvas"]', click('[data-wm-template], [data-wm-open], [data-wm-action="create-canvas"]')),
      s('Widget catalogue', 'Add widget opens a searchable catalogue with categories and grid/list views. Adding a widget changes your current draft; the tutorial never adds one for you.', '[data-wm-action="catalog"]', click('[data-wm-action="catalog"]')),
      s('Browse available widgets', 'Search or filter the catalogue, then add a panel if useful. Unique widgets cannot be added twice.', '.widget-catalog-cards', click('[data-wm-add]')),
      s('Panel stock setups', 'Click a panel ticker to search. Recent Search and Clear All apply to that panel; a stock change updates linked setup panels, while comparison groups stay independent. Unsent ticket drafts require confirmation.', '[data-wm-search]', click('[data-wm-search]'), { closeDialog:true }),
      s('Move, resize and maximize', 'Drag a non-interactive header area to move a widget. Move and resize handles support arrow keys; occupied boundaries stop resizing, and a blocked drop moves only the active widget to free space.', '[data-wm-header], [data-wm-resize]', null),
      s('Layout controls', 'Use maximize to focus a panel, duplicate eligible panels, or remove a widget. Lock prevents editing; Undo reverses workspace changes.', '[data-wm-max]', click('[data-wm-max]')),
      s('Save and options', 'Save stores the workspace locally; unsaved drafts also survive refresh. Workspace options provide rename, duplicate, restore and delete; cloud sync and sharing are not connected.', '[data-wm-action="save"], [data-wm-menu]', click('[data-wm-action="save"]'))
    ]),
    t('charts', 'workspace', 'Charts and technical analysis', 'Stock selection, periods, chart type, indicators and technical summaries.', 'trading', 'coverage', [
      s('Select the chart stock', 'Use the Price chart stock selector to choose its stock. In Classic, every chart, orderbook, Buy / Sell, Technical and Fundamental panel keeps its own stock. Running Trade shows all stocks. Use each panel’s stock picker independently; other panels and order drafts stay unchanged. Other single-stock desks keep linked panels.', '[data-widget-type="chart"] [data-wm-search]', click('[data-widget-type="chart"] [data-wm-search]')),
      s('Time periods', 'Choose daily, weekly or monthly candles. The free TradingView IDX widget provides end-of-day data; it does not provide real-time intraday prices.', '[data-wm-frame]', click('[data-wm-frame]')),
      s('Chart presentation', 'Use the chart-style menu inside TradingView to change the presentation. TradingView supplies this chart data separately from MAPS simulated quotes and orders. Choose Next when you are ready.', '[data-widget-type="chart"] .wm-tv-slot'),
      s('Indicators', 'Use Indicators inside the TradingView toolbar to add studies, and the left toolbar for drawings. These controls belong to the embedded chart. Choose Next to continue.', '[data-widget-type="chart"] .wm-tv-slot'),
      s('Technical panel', 'The Technical widget provides moving averages and indicator details for its selected stock. Use its Daily or other analysis timeframe controls independently of the chart.', '[data-widget-type="technical"]', click('[data-analysis-frame]'), { closeDialog:true }),
      s('Give charts more room', 'Maximize a chart or resize its edges to inspect it more closely. Restore returns to the existing canvas layout.', '[data-widget-type="chart"] [data-wm-max]', click('[data-widget-type="chart"] [data-wm-max]'))
    ]),
    t('watchlists', 'workspace', 'Watchlists and market widgets', 'Groups, favorites, sorting, stock actions and transaction tapes.', 'watchlist', 'workspace', [
      s('Watchlist groups', 'Choose a custom watchlist, all stocks, or portfolio holdings. Custom groups support create, rename, favorite and delete.', '[data-wl-menu="groups"]', click('[data-wl-menu="groups"]')),
      s('Add stocks', 'The Add stock control searches the local stock universe. Add or remove symbols in a custom list; virtual lists cannot be edited.', '[data-wl-menu="add"]', click('[data-wl-menu="add"]')),
      s('Sort and display', 'Sort stocks by the available metrics and direction; pinned stocks stay on top. Switch between compact and complete display.', '[data-wl-menu="sort"], [data-wl-display]', click('[data-wl-menu="sort"], [data-wl-display]')),
      s('Stock actions', 'Select a stock to open its issuer detail page. Right-click a watchlist stock for actions such as pinning, analysis and trading.', '[data-wl-row]', click('[data-wl-row]')),
      s('Market widgets', 'Market movers ranks the sample universe. Running trade follows its selected stock; Market running trade covers multiple stocks and can filter Buy or Sell.', '[data-widget-type="movers"], [data-widget-type="running"], [data-widget-type="market-tape"]', null, {page:'trading'})
    ]),
    t('portfolio', 'portfolio', 'Multi-asset portfolio', 'Scenarios, asset totals, allocation, holdings and read-only product details.', 'portfolio', 'data', [
      s('Portfolio overview', 'Total value sums holdings at market value; invested cost is the remaining cost basis. Unrealized P&L excludes cash, realized gains, dividends and coupons.', '[data-ma-kpi]', null, { prepare:[tab('[data-portfolio-tab="My Portfolio"]')] }),
      s('Portfolio scenarios', 'Switch between All Assets, Stocks Only, Bonds & Mutual Funds Only, and Empty Portfolio. This session-only display filter does not change your actual demo account.', '#ma-scenario', change('#ma-scenario')),
      s('Asset classes', 'Choose Stocks, Bonds or Mutual Funds for asset-specific metrics. All Assets separates holdings with subtotals and hides empty sections.', '[data-ma-tab]', click('[data-ma-tab]')),
      s('Allocation', 'Allocation excludes cash. All Assets groups by asset class; an individual asset tab groups its holdings.', '.ma-allocation, .allocation-chart, .portfolio-side'),
      s('Find holdings', 'Each asset table has independent search, sorting and pagination. Empty scenarios still leave all asset tabs available.', '[data-ma-search]', input('[data-ma-search]')),
      s('Bond and fund details', 'Click a bond or mutual fund holding for its read-only product and valuation panel. Stocks retain their existing Buy / Sell transaction flows.', '[data-ma-detail]', click('[data-ma-detail]')),
      s('Recent executions', 'Recent Executions reflects the existing sample stock activity. Sample valuation dates and demo labels distinguish these values from a live portfolio.', '.portfolio-side', null, { closeDialog:true })
    ]),
    t('performance', 'portfolio', 'Portfolio history and performance', 'Transaction history, realized filters, equity charts, allocation and trade statistics.', 'portfolio', 'data', [
      s('Transaction history', 'History lists the sample ledger. Switch All / Realized and filter by symbol or period.', '[data-portfolio-tab="History"]', click('[data-portfolio-tab="History"]')),
      s('History filters', 'Use symbol search and period controls together. Realized mode offers its own filter for the realized trades shown.', '#pf-hist-q', input('#pf-hist-q'), { prepare:[tab('[data-portfolio-tab="History"]')] }),
      s('Performance', 'Open Performance to inspect the illustrative equity and return series alongside the benchmark.', '[data-portfolio-tab="Performance"]', click('[data-portfolio-tab="Performance"]')),
      s('Performance periods', 'Change the available chart period or view to compare the same illustrative series. This is not a calculated account return.', '[data-hub-set="pf.range"], [data-hub-set="pf.chart"]', click('[data-hub-set="pf.range"], [data-hub-set="pf.chart"]'), { prepare:[tab('[data-portfolio-tab="Performance"]')] }),
      s('Allocation and summary', 'Switch Stocks / Sub-Sector to inspect stock allocation and expand group members. Review the trade summary and realized statistics below.', '[data-hub-set="pf.alloc"]', click('[data-hub-set="pf.alloc"]'))
    ]),
    t('orders', 'trading', 'Stock orders and order management', 'Buy / Sell, review, order status, amend, withdraw and conditional rules.', 'portfolio', 'orders', [
      s('Open a stock ticket', 'Choose Buy or Sell on a stock holding to open the existing order ticket. These are real demo-account interactions, not a separate practice account.', '[data-action="portfolio-buy"], [data-action="portfolio-sell"]', click('[data-action="portfolio-buy"], [data-action="portfolio-sell"]'), { prepare:[tab('[data-portfolio-tab="My Portfolio"]')] }),
      s('Price, lots and fees', 'Set the stock, side, price and lots. One lot is 100 shares; the ticket shows fees, buying power or available lots, and the estimated total.', '#portfolio-lot', input('#portfolio-lot')),
      s('Review before placing', 'Review checks the existing order validation rules. You may go back and edit; only the final Buy / Sell button submits the simulated order.', '[data-action="portfolio-review"]', click('[data-action="portfolio-review"]')),
      s('Confirm deliberately', 'If you choose to submit, executable limits fill immediately and other orders remain Open. Next or Skip lets you continue without creating an order.', '[data-action="confirm-order"]', click('[data-action="confirm-order"]')),
      s('Orders & history', 'Review order statuses, executions, positions and conditional rules in the order center.', '[data-portfolio-tab="Orders & history"]', click('[data-portfolio-tab="Orders & history"]'), { closeDialog:true }),
      s('Amend an open order', 'Amend changes the remaining order while retaining its filled quantity and recording a replacement. Only eligible Open or Partial orders offer this action.', '[data-action="amend-direct"]', click('[data-action="amend-direct"]'), { prepare:[tab('[data-portfolio-tab="Orders & history"]'), tab('[data-order-tab="Orders"]')] }),
      s('Withdraw orders', 'Withdraw cancels the remainder only. Select eligible rows for batch withdrawal; each result is reported separately.', '[data-action="withdraw-direct"], [data-action="withdraw-selected"]', click('[data-action="withdraw-direct"], [data-action="withdraw-selected"]'), { closeDialog:true }),
      s('Executions and positions', 'Use the order-center tabs to inspect executions and positions. Partial fills and rejected validation are represented by explicit statuses.', '[data-order-tab]', click('[data-order-tab]'), { closeDialog:true }),
      s('Conditional rules', 'The conditional editor stores local demo rules with its existing controls. There is no live condition monitoring or exchange submission.', '[data-action="new-conditional"]', click('[data-action="new-conditional"]'), { prepare:[tab('[data-order-tab="Conditional"]')] }),
      s('Finish reviewing', 'Demo fills update cash and stock holdings. Withdrawal affects only unfilled quantity; no actual funds move.', '[data-portfolio-tab="Orders & history"]', null, { closeDialog:true })
    ]),
    t('fast-trade', 'trading', 'Fast Trade', 'Price ladder, lots, execution mode, open orders and dock controls.', 'trading', 'orders', [
      s('Open Fast Trade', 'The lightning control opens the existing Fast Trade dock for a stock. It can also be added as a workspace widget.', '[data-action="fast-trade"]', click('[data-action="fast-trade"]')),
      s('Stock and lots', 'Set the stock and lot quantity before interacting with a ladder price. Existing account validation applies to every order.', '[data-ft-lot]', input('[data-ft-lot]'), { fastTrade:true }),
      s('Execution mode', 'Review the available execution modes before using the ladder. Quick actions can submit directly; use deliberate clicks because they affect your demo account.', '[data-ft-mode]', click('[data-ft-mode]')),
      s('Price ladder', 'The ladder shows prices, depth and your order markers. Buy / Sell actions use the current lots and mode; Next continues without trading.', '[data-ft-rows]'),
      s('Manage orders', 'Order markers expose details, amend and withdraw for eligible orders; expand the dock to see its active-order list. Bulk withdrawal offers confirmation for the selected side.', '.ft-active, [data-ft-marker], .ft-bulk', click('[data-ft-marker]')),
      s('Display and dock', 'Settings controls ladder display and levels. Expand or resize the dock for more room; close it when finished.', '[data-ft-settings]', click('[data-ft-settings]'))
    ]),
    t('markets', 'market', 'Markets dashboard', 'Market panels, rankings, trades, sectors, broker activity and layout controls.', 'markets', 'data', [
      s('Market overview', 'Markets combines index context, movers, the running trade tape, sector information and broker activity. Inspect each panel’s demo-data label.', '.mk-grid'),
      s('Movers', 'Switch gainers, losers, value, volume, frequency, indicative auction values or net foreign rankings.', '[data-hub-set="mk.movers"]', click('[data-hub-set="mk.movers"]')),
      s('Transaction tape', 'Pause the tape to inspect it, or open its source and filtering controls. These values are local demo data.', '[data-mk-filter]', click('[data-mk-filter]')),
      s('Filters', 'Use the existing tape filter options and Apply or Reset. Filters change the view, not the underlying account.', '[data-mk-filter-apply]', click('[data-mk-filter-apply]')),
      s('Stock actions', 'Click a stock ticker for the shared action menu, which can open analysis, trading or other stock destinations.', '[data-hub-stock]', click('[data-hub-stock]'), { closeDialog:true }),
      s('Sector and broker context', 'Expand sector rows or choose broker activity to inspect the corresponding market context.', '[data-hub-set="mk.openSector"], [data-mk-broker]', click('[data-hub-set="mk.openSector"], [data-mk-broker]')),
      s('Calendar', 'Explore Today, Economic, Dividend, Stock Split and Reverse Split. Read the demo labels and the available event dates in each view.', '[data-hub-set="mk.calendar"]', click('[data-hub-set="mk.calendar"]')),
      s('Global context', 'Switch Index, Commodities and Currencies to inspect the available global values. The source labels distinguish imported snapshots, proxies and illustrative values.', '[data-hub-set="mk.global"]', click('[data-hub-set="mk.global"]')),
      s('Market actors', 'Top Broker, Top Stock and Insider Activity provide the existing participant views. Use the shared investor, market and period filters where shown.', '[data-hub-set="mk.actors"]', click('[data-hub-set="mk.actors"]')),
      s('Customize the view', 'Drag panel headers to reorder and gaps to resize. Maximize a panel or use fullscreen; Reset layout restores the Markets panel arrangement.', '[data-mk-drag], [data-hub-fullscreen]')
    ]),
    t('broker', 'market', 'Broker analysis and ownership', 'Broker / stock activity, filters, flows, distribution and ownership.', 'broker', 'data', [
      s('Two analysis views', 'Broker Activity analyzes a broker; Stock Activity analyzes a stock. Both use the shared period, investor and market filters.', '.ba-main-tabs'),
      s('Broker and filters', 'Use the broker picker or date and market controls to inspect the displayed sample activity.', '[data-hub-select="ba.broker"], [data-ba-pick-broker], .ba-filters'),
      s('Flow and distribution', 'Compare broker flows, summaries, distribution and daily activity. Use series controls to compare the available stocks or brokers.', '[data-ba-add-series], [data-ba-toggle-series]', click('[data-ba-add-series], [data-ba-toggle-series]')),
      s('Stock Activity', 'Switch to Stock Activity to inspect broker participation in a chosen stock.', '[data-hub-set="ba.tab"][data-value="Stock Activity"]', click('[data-hub-set="ba.tab"][data-value="Stock Activity"]')),
      s('Choose a stock', 'The stock selector changes this analysis without changing other panels’ symbols.', '[data-hub-select="ba.stock"]', change('[data-hub-select="ba.stock"]'), { prepare:[tab('[data-hub-set="ba.tab"][data-value="Stock Activity"]')] }),
      s('Ownership', 'Inspect Shareholders, Holding, Holders # and Insider. Ownership network uses the available source snapshot; missing source ownership is not invented.', '[data-hub-set="ba.ownTab"]', click('[data-hub-set="ba.ownTab"]')),
      s('Ownership network', 'Where available, open the ownership network and select nodes to inspect relationships and source information.', '[data-sh-open]', click('[data-sh-open]'), { prepare:[tab('[data-hub-set="ba.ownTab"][data-value="Shareholders"]')] })
    ]),
    t('research', 'market', 'Research and financial statements', 'Fundamentals, ownership, company profile, statements, corporate actions and snapshots.', 'research', 'data', [
      s('Choose a company', 'Research keeps its own selected stock. Expand the company selector to search the locally available records.', '.research-selector', click('.research-selector summary'), { research:'Fundamental' }),
      s('Fundamental data', 'Use the metric search and available metric details to inspect valuations, profitability and source formatting. Missing data remains a dash.', '[data-research-tab="Fundamental"]', click('[data-research-tab="Fundamental"]')),
      s('Ownership and profile', 'Pemegang saham displays available ownership records and its network. Profil shows the selected company’s available profile data.', '[data-research-tab="Pemegang saham"], [data-research-tab="Profil"]', click('[data-research-tab="Pemegang saham"], [data-research-tab="Profil"]')),
      s('Financial reports', 'Laporan keuangan opens actual locally bundled income statements, balance sheets and cash flow statements for this company.', '[data-research-tab="Laporan keuangan"]', click('[data-research-tab="Laporan keuangan"]')),
      s('Statement types', 'Switch Laba Rugi, Neraca and Arus Kas. The workspace financial report widget reuses this same statement interface and data.', '[data-report-kind]', click('[data-report-kind]'), { prepare:[tab('[data-research-tab="Laporan keuangan"]')] }),
      s('Periods and units', 'Switch Tahunan / Kuartalan, search statement items and choose monetary units. Scroll the historical columns and rows inside the report.', '[data-report-frequency]', click('[data-report-frequency]')),
      s('Search statement items', 'Search filters financial statement rows without changing the underlying source values.', '[data-statement-search]', input('[data-statement-search]')),
      s('Monetary display', 'Change the monetary scale to compare historical values in the chosen IDR unit. Share counts keep their own units.', '[data-statement-scale]', change('[data-statement-scale]')),
      s('Corporate actions', 'Corporate Action lists available events and filters. Open an event for the existing details.', '[data-research-tab="Corporate Action"]', click('[data-research-tab="Corporate Action"]')),
      s('Market snapshot', 'Snapshot pasar displays the available stock snapshot and source context. It is not a live market-data subscription.', '[data-research-tab="Snapshot pasar"]', click('[data-research-tab="Snapshot pasar"]'))
    ]),
    t('news', 'market', 'News and saved articles', 'Search, categories, saved articles, pagination and in-app reading.', 'news', 'boundary', [
      s('News list', 'The News page is clearly labeled as fictional demo content. Articles are ordered newest first with ten per page.', '.news-feed'),
      s('Search', 'Search article titles, summaries or related stock codes. Changing search resets pagination.', '#news-search', input('#news-search')),
      s('Categories', 'Choose All, Market, Company, Economy, Industry or Regulation. Categories combine with search and Saved.', '[data-news-category]', click('[data-news-category]')),
      s('Save an article', 'Bookmark an article to keep it in this browser’s localStorage. Click again to unsave.', '[data-news-bookmark]', click('[data-news-bookmark]')),
      s('Saved filter', 'Saved shows bookmarks together with the current category and search. An empty result does not delete any bookmarks.', '[data-news-saved]', click('[data-news-saved]')),
      s('Pages', 'Use numbered pages or Previous / Next. Disabled page buttons indicate the current limits.', '.news-pagination', click('[data-news-page]:not(:disabled)')),
      s('Read an article', 'Open a headline for the local article body and metadata. An original-article link appears only when a valid source URL exists.', '.news-headline', click('.news-headline')),
      s('Return to the list', 'Back to News preserves search, category, Saved and the current page.', '[data-news-back]', click('[data-news-back]'))
    ]),
    t('stream', 'market', 'Stream', 'Local posts, reactions, polls, stock tags, news and research feeds.', 'stream', 'boundary', [
      s('Investor stream', 'This is a local demonstration feed. Choose its available categories and audience filters to narrow the posts.', '[data-hub-set="st.cat"]', click('[data-hub-set="st.cat"]')),
      s('Search and audience', 'Search the current feed or limit the audience to your watchlists using the existing controls.', '[data-st-search]', click('[data-st-search]')),
      s('Post interactions', 'Reactions, votes, comments, polls and prediction stances use the existing local interactions. Stock tags open the shared stock actions.', '[data-st-react], [data-st-comments], [data-st-poll]', click('[data-st-react], [data-st-comments], [data-st-poll]')),
      s('Compose', 'The composer supports the attachments and tools shown in its toolbar. Publishing updates the demo feed locally; no message reaches a real investor.', '[data-st-compose]', click('[data-st-compose]')),
      s('News and research', 'Switch Stream, News and Research for the existing feed types. Use article or research entries for their available detail views.', '[data-hub-set="st.main"]', click('[data-hub-set="st.main"]'), { closeDialog:true })
    ]),
    t('chat', 'market', 'Chat', 'Conversations, requests, local messages, attachments and privacy.', 'chat', 'boundary', [
      s('Conversations', 'Choose an existing conversation or search contacts using New Message. All conversations are local demo interactions.', '[data-ch-open], [data-ch-newmsg]', click('[data-ch-open], [data-ch-newmsg]')),
      s('Messages and requests', 'Switch between Messages and Requests. Requests offer accept, delete and block controls; use them deliberately.', '[data-hub-set="ch.tab"]', click('[data-hub-set="ch.tab"]')),
      s('Write a message', 'Use the active conversation’s message field, emoji and attachment controls. Sending changes only this browser’s demo conversation.', '[data-ch-send], [data-ch-emoji], [data-ch-attach]'),
      s('Conversation options', 'The conversation menu provides local controls including automatic order sharing, clear, delete and block. Order sharing must be explicitly enabled.', '[data-ch-menu], [data-ch-autoshare]', click('[data-ch-menu], [data-ch-autoshare]')),
      s('Privacy', 'The privacy control opens the available messaging preferences. Nothing here connects to a real messaging service.', '[data-ch-privacy]', click('[data-ch-privacy]'))
    ]),
    t('eipo', 'market', 'E-IPO', 'Fictional offerings, phases, underwriters, details and demo subscriptions.', 'eipo', 'boundary', [
      s('Offerings', 'E-IPO uses fictional issuers for demonstration. Choose an offering phase to review the available entries.', '[data-hub-set="ipo.phase"]', click('[data-hub-set="ipo.phase"]')),
      s('Offering details', 'Select an offering to inspect its schedule, pricing, underwriter and the available documents. Some phases can have no offerings.', '[data-hub-set="ipo.selected"]', click('[data-hub-set="ipo.selected"]')),
      s('Underwriters', 'Use the mode selector to inspect underwriter records and return to offerings. These views do not fetch external offering data.', '[data-hub-select="ipo.mode"]', change('[data-hub-select="ipo.mode"]')),
      s('Demo subscription', 'Eligible offerings expose a local subscription ticket. Review before confirming; cancellation controls apply only where available.', '[data-ipo-order]', click('[data-ipo-order]')),
      s('Review the boundary', 'There is no real IPO allocation or brokerage submission. Only choose confirmation if you want to update the local demo record.', '.ipo-detail, .modal')
    ]),
    t('screener', 'tools', 'Stock discovery', 'EZ Finder, candlestick patterns, graphic patterns, results and saved analyses.', 'screener', 'coverage', [
      s('Screening methods', 'EZ Finder, Candle and Graphic use the existing sample screening logic. Rule Screener provides a separate configurable rules interface.', '.discovery-tabs'),
      s('EZ Finder', 'Choose a category, then a preset and its available conditions. Run the existing screen to inspect matching stocks.', '[data-ez-category]', click('[data-ez-category]'), { prepare:[tab('[data-discovery-tab="EZ Finder"]')] }),
      s('Presets and logic', 'Choose a preset or condition and use the available AND / OR logic. Screening and saved analyses remain local.', '[data-ez-preset], [data-custom-condition], [data-ez-logic]', click('[data-ez-preset], [data-custom-condition], [data-ez-logic]')),
      s('Candlestick patterns', 'Candle offers pattern slots and available candlestick patterns. Pattern matches are simulated.', '[data-candle-pattern]', click('[data-candle-pattern]'), { prepare:[tab('[data-discovery-tab="Candle"]')] }),
      s('Graphic patterns', 'Graphic offers chart-pattern selections using the same existing snapshot. Inspect the displayed criteria before screening.', '[data-graphic-pattern]', click('[data-graphic-pattern]'), { prepare:[tab('[data-discovery-tab="Graphic"]')] }),
      s('Results and analysis', 'Open a matching stock to analyze it in Workspace, or use the available saved-analysis actions. Back to screening results returns to the existing result view.', '[data-discovery-stock], [data-analysis-open], .discovery-page')
    ]),
    t('rule-screener', 'tools', 'Rule Screener', 'Preset catalog, rule builder, universe, results, sorting and watchlist selection.', 'screener', 'coverage', [
      s('Rule catalogue', 'Rule Screener offers existing presets, categories, favorites and your local custom rules.', '[data-sr-open]', click('[data-sr-open]'), { prepare:[tab('[data-discovery-tab="Rule Screener"]')] }),
      s('Screen results', 'Inspect matched stocks and click column headers to sort. Results use the bundled universe and current sample metrics.', '[data-sr-sort]', click('[data-sr-sort]')),
      s('Create a rule', 'Create opens a draft for a named screen with a description. Saving makes a local custom screen; the tutorial does not save it for you.', '[data-sr-create]', click('[data-sr-create]')),
      s('Conditions and universe', 'Choose metrics, comparisons and values; add basic or ratio rules as needed. The universe controls which stocks are screened.', '[data-sr-add], [data-sr-universe]', click('[data-sr-add], [data-sr-universe]')),
      s('Save or cancel', 'Save only if you want to keep this custom screen. Cancel returns without creating one; Next can continue without saving.', '[data-sr-save], [data-sr-cancel]', click('[data-sr-save], [data-sr-cancel]')),
      s('Use the results', 'Save or cancel a draft to return to results. Select result rows to add stocks to a watchlist, edit the screen, or adjust displayed metrics using the existing tools.', '[data-sr-select], [data-sr-edit], [data-sr-addmetric], .sr-main')
    ]),
    t('preferences', 'tools', 'Settings, alerts and display', 'Theme, workspace browsing, source details, local alerts and account boundaries.', 'settings', 'design', [
      s('Appearance', 'Choose a light or dark theme. Hotkeys has separate General and Trade groups, with switches to enable shortcuts.', '.settings-content [data-settings-theme]', click('.settings-content [data-settings-theme]'), {prepare:[{click:'[data-settings-section="appearance"]'}]}),
      s('Market data source', 'View source explains whether quotes come from the bundled universe, a dated snapshot or demo values.', '.settings-content [data-action="market-data"]', click('.settings-content [data-action="market-data"]'), { reference:ref.data,prepare:[{click:'[data-settings-section="help"]'}] }),
      s('Price alerts', 'Manage opens the existing local price-alert interface. These reminders do not connect to a live monitoring service.', '.settings-content [data-action="alerts"]', click('.settings-content [data-action="alerts"]'), { closeDialog:true,prepare:[{click:'[data-settings-section="workspace"]'}] }),
      s('Local reminder controls', 'Use the dialog’s stock, condition and price controls to add a reminder, or delete an existing one. These actions affect your actual local demo reminders.', '.modal', null),
      s('Account reset boundary', 'Reset sample account is separate from learning progress and resets trading data. Learning Center’s Reset Learning Progress clears only tutorial progress.', '.settings-content [data-action="reset-demo"]', null, { closeDialog:true, reference:ref.boundary,prepare:[{click:'[data-settings-section="help"]'}] })
    ])
  ];
  // Reopen transient panels on Resume/Previous without saving or submitting.
  const byId = id => tutorials.find(t=>t.id===id);
  const addPrep = (id, indices, preparations) => indices.forEach(i=>byId(id).steps[i].prepare=[...preparations,...(byId(id).steps[i].prepare||[])]);
  addPrep('news',[0,1,2,3,4,5,6],[{click:'[data-news-back]'}]);
  addPrep('news',[7],[{click:'.news-headline',unless:'[data-news-back]'}]);
  addPrep('workspaces',[3,4],[{click:'.workspace-tab.active [data-wm-open]',unless:'[data-wm-action="catalog"]'}]);
  byId('workspaces').steps[4].prepare.push({click:'[data-wm-action="catalog"]',unless:'.widget-catalog-cards'});
  addPrep('orders',[1,2,3],[{ticket:true,unless:'#portfolio-lot, [data-action="confirm-order"]'}]);
  byId('orders').steps[3].prepare.push({action:'portfolio-review',unless:'[data-action="confirm-order"]'});
  byId('orders').steps[2].expected.result='[data-action="confirm-order"]';
  byId('orders').steps[3].expected.gone='[data-action="confirm-order"]';
  addPrep('orders',[5,6,9],[tab('[data-portfolio-tab="Orders & history"]')]);
  addPrep('portfolio',[1,2,3,4,5,6],[tab('[data-portfolio-tab="My Portfolio"]')]);
  addPrep('performance',[4],[tab('[data-portfolio-tab="Performance"]')]);
  byId('orders').steps[7].page='trading';
  byId('orders').steps[7].text='The Workspace Order center also offers Positions and Conditional alongside Orders and Executions. Each tab displays the existing local records.';
  byId('orders').steps[8].page='trading';
  addPrep('research',[4,5,6,7],[tab('[data-research-tab="Laporan keuangan"]')]);
  addPrep('markets',[1],[tab('[data-hub-set="mk.discover"][data-value="Movers"]')]);
  addPrep('markets',[3],[{click:'[data-mk-filter]',unless:'[data-mk-filter-apply]'}]);
  addPrep('fast-trade',[1,2,3,4,5],[{click:'[data-action="fast-trade"]',unless:'[data-ft-lot]'}]);
  addPrep('chat',[2,3],[{click:'[data-hub-set="ch.tab"][data-value="Messages"]',unless:'.ch-list [data-ch-open]'}, {click:'.ch-list [data-ch-open]',unless:'[data-ch-send], .ch-skel'}]);
  addPrep('screener',[2],[{click:'[data-ez-category]',unless:'[data-ez-preset], [data-custom-condition]'}]);
  addPrep('rule-screener',[3,4],[{click:'[data-sr-create]',unless:'[data-sr-save]'}]);
  addPrep('preferences',[3],[{action:'alerts',unless:'.modal'}]);
  window.MAPSLearningData = { categories, tutorials, references:ref };
})();
