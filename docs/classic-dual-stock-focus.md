# Classic: all trades and two stock groups

Classic shows one all-stocks Running Trade and two independent Chart, Orderbook and Buy / Sell groups, initially AADI and BBCA. The tape includes stock, time, action, price, lots, value and market. Pause freezes its rows; stock and Buy/Sell filters work independently of the two selected stocks. Clicking a tape ticker replaces the highlighted group, with the same draft guard as stock search. Price clicks open a separate order review flow.

Highlight a chart or group to fill Technical and Fundamental. Both orderbooks and tickets keep their own stocks. Each ticket retains its own price, quantity, side, market and validity while focus changes. Replacing a stock asks before resetting that group's dirty or pinned draft; Cancel keeps all selections and drafts. Clicking an orderbook price fills only the corresponding ticket. Orders from either ticket validate and review against that stock; confirmation clears only the submitted ticket quantity. Both use the existing simulated trading engine and shared account balances.

Selected stocks, focus, drafts and geometry survive reload, save and restore. Chart contexts and intervals remain independent. Other workspace templates retain their existing rules. Form fields have unique IDs and correctly scoped labels, totals and validation messages.

The prior default Classic layout upgrades once to an all-market tape and two groups. Stock choices, chart IDs and the active order draft are retained. Custom panel geometry is kept, redundant single-stock tapes are archived, and missing group panels are added in free space. Saved snapshots and clean baselines are upgraded too. Removing a widget deliberately does not recreate it on refresh.

`node verify-classic-focus-e2e.cjs` verifies both tickets through validation, preview, cancel, confirmation, market metadata and draft isolation; ticker replacement guards; all-market filters and pause; iframe focus; unique IDs; reload and prior-layout migration; responsive themes and browser errors. Automated chart content uses a fixture; production preview retains TradingView.
