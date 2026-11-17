# Classic: independent stock panels

Classic starts with all-stocks Running Trade, two charts, two orderbooks, two Buy / Sell tickets, Technical and Fundamental. The first row defaults to ADRO, the second to BBCA, and analysis panels to ADRO. Every stock panel can independently select any supported stock. There is no shared focus selector, automatic focus synchronization, or default Order Center.

Changing a chart, orderbook, Technical or Fundamental affects only that panel. Each Buy / Sell retains its own stock, price, lots, side, market and validity. Replacing a dirty or pinned ticket stock asks for confirmation; cancellation leaves every choice intact, and confirmation resets only that ticket. Stock and draft changes survive reload, save and restore. Chart browsing contexts and intervals remain independent.

Orderbook price clicks fill a ticket that already uses the same stock, preferring the ticket in the same row. If neither ticket matches, the price opens a separate stock-specific order form without altering embedded tickets. Running Trade filters do not change panel selections. Clicking a tape ticker opens issuer details. Both Buy / Sell tickets use the shared demo account and existing validation, review and confirmation flow.

Existing stock selections, drafts, panel IDs, geometry and saved snapshots are preserved during migration. The old Order Center widget configuration is archived; account orders and executions remain available in Portfolio. Defaults apply to new panels, rather than overwriting saved choices. Other workspace templates retain their established linking rules.

`node verify-classic-focus-e2e.cjs` verifies independent selection in every panel type, unaffected ticket drafts, validation and order submission, dirty-ticket guards, orderbook routing, tape filters, iframe isolation, save/reload/restore, old-layout migration, added panels, other-template isolation, responsive themes and browser errors. Automated hosted charts use a fixture; the preview retains TradingView.
