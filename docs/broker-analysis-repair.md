# Broker Analysis repair

The Broker page now scrolls as one document. Cards grow to their content instead of sharing two constrained viewport rows. The calendar and shareholder counts remain readable, while wide tables use horizontal scrolling on small screens. Workspace widgets retain their own sizing behavior.

Behavior changes:

- Flow charts and totals use exactly the selected trading dates. Single-day charts show an explicitly illustrative intraday path whose endpoint equals the selected day's net total. They no longer silently substitute a month of history.
- Summary and Distribution share positive-only Net/Gross rankings and Value/Volume calculations. Net rows display net amounts. Average prices remain weighted gross-side averages; an unavailable average displays an em dash.
- Distribution uses two ranked bar lists on one common scale. The old proportional ribbons did not represent observed buyer/seller pairs, so they have been removed.
- Calendar cells and their footer reconcile over selected dates in the displayed month. A month selector appears for multi-month ranges. Average price is gross value divided by gross shares, including when net lots cancel to zero.
- Daily/weekly/monthly tables use the selected range and pagination. Returns compare each group's ending close against the trading day before that group.
- Uploaded ownership is identified by its source snapshot date and kept separate from demo holding history, monthly shareholder counts and insider disclosures. Missing or failed uploads show an empty/error state with retry rather than invented owners. Holding chart percentages use a consistent 0–100 scale.
- Broker picker radios have a fixed circular size. Search, type filters, arrow/Enter selection and Escape focus are preserved. Removing every chart series leaves an intentional empty state, and filter changes preserve manually selected series.
- Switching the main tab clears any old panel maximization so the next dashboard cannot become hidden. Neutral gauge labels use neutral styling. Random board and Syariah badges have been removed.

Validation: the existing unit/data suite, `verify-broker.cjs`, `verify-broker-e2e.cjs`, `verify-stock-selectors-e2e.cjs`, `verify-fast-trade-e2e.cjs`, and `verify-template-flow-e2e.cjs` passed. Browser checks cover filter/math reconciliation, month and table navigation, ownership failure/retry, missing records, picker keyboard behavior, maximization, four responsive sizes and both themes. No browser runtime errors occurred.

Broker data remains deterministic demo data for the 20 sample brokers. Weekday ranges are an illustrative calendar, not a complete exchange holiday calendar. Uploaded ownership files are unchanged. No push or deployment is part of this local review.
