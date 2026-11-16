# Widget drag placement

Mouse dragging supports two explicit destinations:

- Empty canvas: place the moving panel to the nearest pixel, keeping every other panel fixed. Width, height, stock and widget settings stay unchanged.
- Another panel: insert in reading order using the existing Markets-style packing. This applies only when dropped on that panel.

The full widget follows the pointer with a dashed outline and stays at the drop position. Other widgets remain stationary during the gesture. The outline changes color if a drop would be invalid. Hit testing always uses original grid geometry, so crossing several panels cannot accumulate reorder operations. A narrow gap is blocked instead of searching for an unrelated free position. Releasing outside the canvas, Escape, pointer cancellation or lost focus leaves the layout unchanged.

Dragging near an edge scrolls the workspace in that direction. The denser dots are visual guides for free placement. It extends below or to the right of the initial content during a drag and grows as widgets are added. Committing keeps the destination in view. Undo restores the previous geometry; Save and reload retain free placement. Lock, maximize, keyboard reordering and resize behavior remain supported.

Validation: `node verify-workspace-empty-drop-e2e.cjs` reproduces removing Technical and moving Fundamental into the gap, then tests left/right/middle placement, repeated crossings, stationary neighbors, blocked gaps, cancellation, Undo, save/reload and edge scrolling. `node verify-workspace-drag-e2e.cjs` covers occupied-panel insertion, keyboard movement, lock and workspace switching. `node verify-workspaces.cjs` also checks 189 free positions and immutable drop calculations.
