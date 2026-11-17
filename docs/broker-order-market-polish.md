# Broker and order polish

- Broker Stock Activity and Broker Activity's Add symbol use the same stock picker as workspace panels. Search supports ticker/company, logos, keyboard navigation, Escape, clearing history and independent persisted recent searches. Broker selection does not change workspace stocks or unsent tickets. Workspace history records a guarded selection only after confirmation.
- Broker Flow retains the cumulative broker series and transaction table; its Price chart and label are removed.
- Embedded Buy/Sell, standalone order forms and Fast Trade offer Tunai, Regular and Nego. Review/back, saved ticket drafts, orders, executions and order details retain the selected market. Legacy orders default to Regular; unknown markets are rejected. These remain demo transactions with the existing simulated fees and execution assumptions. Fast Trade captures the market when confirming the selected ladder order.
- Fresh single-stock workspaces start with AADI. Saved stock selections remain intact, and comparison templates retain independent groups.
- Papan Khusus places existing demo notation badges directly beside the ticker. No notation data or membership is changed.
- Scrollbars are visually hidden throughout the app. Overflow and wheel, trackpad, touch and keyboard scrolling remain enabled. Workspace widget contents can receive keyboard focus. Cross-origin chart content remains controlled by its chart provider.

`node -r ./tools/demo-test-session.cjs verify-broker-market-polish-e2e.cjs` covers the complete requested flow, including all three markets for Buy/Sell, order execution metadata, Fast Trade, draft reload, Broker history and selection isolation, badge alignment, hidden scrollbars and actual wheel/keyboard scrolling. Trading, linked-workspace, Broker, Portfolio and Fast Trade suites cover surrounding behavior.

## Special board row presentation

The supplied Papan Khusus screenshots define the row hierarchy: logo, ticker and inline classification tags; company below; right-aligned price above signed absolute and percentage change. Day Trade uses a violet bolt/4x demo badge, Trading Limit a 35% demo badge, Suspended a red label, and FCA/Notasi Khusus separate amber letters. Values are visual demonstration fixtures, not verified eligibility or broker limits. Existing deterministic demo membership and quote data remain in use. Known screenshot notation examples are GOTO N, CBRE/GIAA E X, MENN S Y X, LAPD E X. Missing demo boards show an empty state without claiming official daily coverage. Selected category scroll position survives quote updates.

UMA, Unsuspended and FCA Out have no supplied event records in the demo and render centered category-specific empty states. Adding event records will populate their rows. Papan Khusus and Movers share the standard chip appearance in one horizontally scrollable line, with separate retained scroll positions.
