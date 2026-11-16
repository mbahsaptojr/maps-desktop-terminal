# Add Widget flow

Choosing a widget replaces the catalog with a popup showing the selected widget. Its orange Focus icon adds the widget at an open position, scrolls it into view, and highlights it. The icon is only in the popup. Closing the popup or pressing Escape leaves the workspace unchanged. The scroll and zoom animation respect the reduced-motion preference. Unique widgets are disabled when already present. Duplicate also reveals the new copy. The catalog has one scrolling results list.

Workspace redraws retain the main scroll position and each widget body's scroll position when the workspace ID is unchanged. Switching workspaces or opening another page does not copy the previous workspace's position.

Stock Discovery opens the selected EZ Finder, Candle or Graphic screener. A return action remembers the originating workspace and widget. Results open an isolated stock order form; simulated orders settle into the existing account while keeping workspace stock selections and ticket drafts intact. Returning reveals the original widget. Extensions register their stock requirements before participating in stock synchronization, keeping market-wide widgets unchanged across reloads.

Validation: `node verify-add-widget-e2e.cjs` covers the recorded narrow-window path, all three screening/order/return flows, cash and execution updates, all 24 catalog definitions, repeated additions, unique protection, geometry, keyboard dismissal, focus and highlight, save/reload, responsive presentation and live simulation. Screenshots are written to ignored `test-results/`. Existing workspace, linked-stock, drag, strategy, trading and portfolio suites also cover surrounding behavior.
