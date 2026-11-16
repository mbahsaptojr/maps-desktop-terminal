# Add Widget flow

The catalog supports several additions in one visit. Its list keeps its scroll position, search and category, unique widgets become disabled, and a fixed footer announces additions. Done / close / Escape returns to the last added panel, scrolls its header into view and focuses it. Duplicate also reveals the new copy. The catalog has one scrolling list rather than nested dialog scrollbars.

Workspace redraws retain the main scroll position and each widget body's scroll position when the workspace ID is unchanged. Switching workspaces or opening another page does not copy the previous workspace's position.

Stock Discovery opens the selected EZ Finder, Candle or Graphic screener. A return action remembers the originating workspace and widget. Results open an isolated stock order form; simulated orders settle into the existing account while keeping workspace stock selections and ticket drafts intact. Returning reveals the original widget. Extensions register their stock requirements before participating in stock synchronization, keeping market-wide widgets unchanged across reloads.

Validation: `node verify-add-widget-e2e.cjs` covers the recorded narrow-window path, all three screening/order/return flows, cash and execution updates, all 24 catalog definitions, repeated additions, unique protection, geometry, keyboard dismissal, save/reload, responsive presentation and live simulation. Screenshots are written to ignored `test-results/`. Existing workspace, linked-stock, drag, strategy, trading and portfolio suites also cover surrounding behavior.
