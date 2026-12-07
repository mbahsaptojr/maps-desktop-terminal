## Markets six independent resize boundaries — local

- Added the left-pair boundary between Running Trade and Calendar. Total: three column boundaries and three independent row boundaries; seven panels retained.
- Native Chrome drag reduced Running Trade by 80 px and increased Calendar by 80 px. IHSG, Global, Market Overview, Discover and Market Actors heights were unchanged.
- Keyboard ArrowDown on the left boundary changed only that pair. Its separate height persisted after reload and reopening Markets.
- Existing saved layouts without leftRows inherit their main row proportions. Cursor-only hover/drag retained.
- JavaScript syntax and whitespace checks passed. No deployment.

## Markets independent right pair and cursor-only borders — local

- Five resize boundaries: three column dividers, one main row divider, one independent right-pair divider. Seven panels retained.
- Native Chrome drag moved Discover / Market Actors by 80 px, with the main panel heights unchanged.
- Main row drag changed IHSG and the other main slots by 40 px while the right pair stayed unchanged.
- Separate row proportions persisted after reload and reopening Markets.
- Removed orange splitter pseudo-elements and Markets header-hover/lifted orange outlines. Resize uses the native cursor; keyboard focus retains its outline.
- Existing panel reordering remains slot-based, including the independent right pair. No deployment.

## Independent Watchlist row resizing — local

- Four cursor-only resize boundaries; five cards retained.
- Native Chrome drag on the right boundary reduced Orderbook from 470 to 390 px and increased Running Trade from 409 to 489 px; Chart and account stayed unchanged.
- Native drag on the center boundary increased Chart from 470 to 510 px; right-column heights stayed unchanged.
- Both independent heights persisted after reload. Pointer behavior, legacy saved-ratio migration and persistence also passed a focused runtime check.
- JavaScript syntax and diff whitespace checks passed. Not deployed.

## Cursor-only resize boundaries — local revision

Removed indicator markup and its hover styling. Separators retain native row/column resize cursors and a keyboard-only focus outline. No icon is rendered at rest or on hover.

## Hover-only resize indicators — local revision

Browser verified: all three idle thumbs have opacity 0 and no grip/dot SVG; hovering a separator shows the directional arrow with opacity 1. Resize hit areas and keyboard access remain. Screenshot: `../maps-watchlist-clean-dividers-local.png`. Local only.

## Three resize handles and sticky headings — local revision, 17 November 2026

Passed direct UI verification: exactly three separators and five cards; pointer drag changes column width and shared top-row height, saved width survives reload; keyboard resizing clamps the center at 320 px and top row at 250 px including borders, without page overflow or card removal. Double-click restores the default split. Native scrolling preserves Orderbook heading and summary positions, Financial header stays at 443 px while its table scrolls 1,109 px, and Order Queue header remains at 236 px while scrolling. Broker headers stay pinned inside the constrained card body. At 390 px all five cards remain, no splitter is visible and document width stays 390 px. Chart remains mounted during direct resizing. Screenshot: `../maps-watchlist-resize-local.png`. Local only; not committed/pushed/deployed.

## Unified level-two chips — local revision, 17 November 2026

Passed direct browser comparison: Corporate Action, Seasonality, financial report type and Papan Khusus all compute to 28 px height, 11 px font, 999 px radius, selected RGB(223,226,229) background and dark selected text. Financial kind selection still works. Fresh Seasonality opens four year rows with 4 Years selected. Markets Discover header hover computes an orange box-shadow spread of exactly 0.5 px; lifted Markets outline width is also 0.5 px. Level-one underline tabs and keyboard focus styling are retained. Screenshots: `../maps-level2-financial-local.png`, `../maps-level2-seasonality-local.png`, `../maps-market-hover-local.png`. Syntax/diff checks passed. Local only.

## Corporate actions and seasonality — local revision, 17 November 2026

Passed browser verification: corporate empty state centered at exactly the results-body center (384.5 px); filters are one horizontally scrolling row; sample preview labels data as illustrative; Dividend returns one card and RUPS two cards. Source data remains empty. Card columns align left and selected/hover chips retain the orange-tinted MAPS surface. Seasonality changes between 4 and 10 rows through chips; future December is unavailable; annual compounded totals from displayed rounded months differ by at most 0.021 percentage points and all probability values reconcile to positive-year counts. At 390 px the document stays 390 px wide while the 850 px heatmap scrolls inside its 316 px container. Screenshots: `../maps-corporate-empty-local.png`, `../maps-corporate-events-local.png`, `../maps-seasonality-local.png`. Syntax and diff checks pass. Local only; no push or deployment.

## Panel search routing — local revision, 17 November 2026

Passed direct browser checks: no standalone Watchlist header chevron; ticker still opens issuer search. Workspace header controls for Price chart, Orderbook, Buy / Sell, Technical and Fundamental open the shared picker. Selecting BBCA updates the chart panel and keeps Workspace visible (no issuer detail root). Chart selection restored to AADI after the check. No push or deployment performed for this revision. Screenshot: `../maps-panel-search-local.png`.

## Watchlist membership and leading chevron — 17 November 2026

Passed direct browser checks: existing checked membership is editable; unchecking all and saving removes the stock row and changes aria-pressed to false. Re-adding fills the star; canceling an uncheck leaves membership true. Issuer badge is removed. Search works from the separate far-left chevron; its vertical center equals the entire issuer block center (108.5 px). Logo precedes the ticker/company block. Screenshot: `../maps-watchlist-final-header.png`.

## Issuer identity and sidebar — 17 November 2026

Passed direct browser checks: tab and Watchlist headers both use 12 px horizontal padding; company name is below the issuer row; Watchlist membership is orange star/text on a transparent surface. Board tags reuse existing Markets sample membership. Expanded MAPS artwork fits its 54 px wordmark container. Logo click collapses the rail from 76 to 56 px, hides navigation labels, shows the original M artwork and persists after reload; clicking again restores the expanded rail. Hover/focus replaces the wordmark with its collapse/expand control. Chart remains mounted during toggles. Screenshots: `../maps-sidebar-collapsed.png`, `../maps-sidebar-expanded.png`.

## Watchlist landing and tab arrows — 17 November 2026

Passed manual browser checks: authenticated app root and ordinary demo login land at Watchlist with the saved issuer. Account and Market tab arrows are absent when all labels fit. Overflowing Details/Activity start with only the right arrow; Details scrolled to the end has only the left arrow (scroll 249/max 249). Search and trade header checks remain as documented below.

## Watchlist header refinement — 17 November 2026

Passed direct browser verification: header issuer search uses the shared panel picker, exact search/Enter selection, persisted recent search and Escape restore. Watchlist is filled for membership in any custom list and switches from false to true immediately after adding an issuer. Duplicate action strip and activity Buy/Sell buttons are absent; orderbook price actions remain. Header Buy/Sell measure 144 px each (295 px combined with gap) against the 340 px right panel. No document horizontal overflow at the reviewed desktop viewport. Screenshot: `../maps-watchlist-header-local.png`.

# Watchlist and issuer detail — design QA

Date: 17 November 2026

final result: passed

## Scope and references

The target is a MAPS adaptation of the supplied Stockbit screenshot and the supplied `ajaib-trade-watchlist.md`, informed by direct observation of the signed-in Ajaib Watchlist. This is an integrated MAPS screen, not a pixel-for-pixel Ajaib clone. Existing Spoqa, Lucide, MAPS orange, dark surfaces, rounding and red-up/blue-down convention remain authoritative.

Source screenshot: `/tmp/maps-ajaib-watchlist-reference.png` (1884 × 1053).
Implementation: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-watchlist-aligned.png` (1884 × 1053, same BBCA/Chart state).
Combined comparison: `/tmp/maps-watchlist-final-comparison.png` (equal display scale).
Additional narrow-screen capture: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-watchlist-mobile.png`.

The private signed-in reference capture stays outside the repository. No source account balances or transactions are copied into the implementation.

## Visual findings and resolution

- Font/typography: Spoqa remains consistent with the rest of MAPS; dense rows and tab labels match the product scale. Company name is subordinate to the ticker, while quote figures retain tabular alignment.
- Spacing/layout: watchlist left, issuer/chart middle, account below, and two market panels right match the supplied hierarchy. MAPS keeps its own header/sidebar and panel gaps. At 1024 and 390 CSS pixels the page stays within the viewport; table/chart areas contain overflow and the narrow screen stacks panels.
- Colors/tokens: existing theme variables are reused. Tab focus/selection uses MAPS orange; positive/negative values use the established red/blue convention. Source blue/green treatments are intentionally adapted.
- Images/icons: original stock logo assets, Lucide controls and hosted TradingView chart are used. There are no screenshot backgrounds or generated replacements for interface controls.
- Copy/content: twelve detail tabs and the three right/account groups are implemented. Uploaded financial/profile data remains source-backed; missing events/news have explicit empty states. Simulated quotes, broker data, queues and monthly history are identified as samples. TradingView IDX uses EOD intervals, an intentional difference from Ajaib's entitled intraday chart.
- Focused surfaces: header and watchlist rows, detail tab bar, quote/depth columns, account cells and right-hand groups were reviewed at full screenshot resolution as well as in the combined comparison. No unresolved P0/P1/P2 visual issues remain.

## Interaction verification

Direct browser checks passed: twelve detail tabs; market/activity/account tab groups; report type/frequency changes; stock routing from Markets, widget watchlist/header, news and global search; separate widget-picker chevron; refresh; signed-out issuer deep-link after login; browser Back; keyboard tab arrows; simulated order review/back without submission; watchlist-add dialog; and return to unchanged Workspace geometry with the same draft lot. The application produced no observed app runtime errors. A third-party chart startup message was observed; the actual chart subsequently loaded and was inspected.

Static workspace geometry and trading settlement/market-validation suites passed. The new automated stock-detail test is included, but its full run is not reported as passed: earlier runs encountered a moving-row selection race and a tab-actionability timeout; the final rerun was not authorized. Browser interaction verification above is independently completed.

## Follow-up notes

P3: an entitled intraday data source would be needed to match Ajaib's intraday intervals; the existing free hosted IDX widget remains EOD. No backend authentication, real orders, or private broker data integration is part of this change.


---

## Previous screen QA

# MAPS login — MERP Alt 1 left-panel adaptation

Source: https://merp-masi-login.masi-8874.chatgpt.site/?lang=en (Alternative 1, light).
Source visual truth: `docs/review/login-alt1-reference-desktop.png`.
Implementation: `docs/review/login-alt1-maps-desktop.png`, `docs/review/login-alt1-maps-mobile.png`.
Full-view comparison: `docs/review/login-alt1-comparison.png`.
Focused comparison: `docs/review/login-alt1-globe-comparison.png`.

## Scope and normalization

Desktop screenshots are 1600 × 1050 physical pixels at 1600 × 1050 CSS pixels, DPR 1. The side-by-side full-view comparison scales each complete image uniformly to 800px wide. The focused comparison uses native 640 × 430 canvas captures at the same initial reduced-motion phase; canvas pixel data is identical. Mobile implementation capture is 390 × 844 at DPR 1. Animated and reduced-motion behavior were tested separately.

The original globe renderer was copied from the supplied site's inline script. The seeded points, orbital paths, links, projection, opacity, satellite glow and angular velocity are unchanged. Only element lookup and mount/unmount cleanup were adapted. No reference image is hotlinked. MAPS uses its existing logo artwork.

Intentional adaptations: retain MAPS' existing 70/30 desktop split and entire right-hand login panel; retain Spoqa and MAPS copy/branding; fit the source globe above the welcome lockup in the larger left region. The reference's 46/54 split, MERP product name and right-hand username/password form are outside the requested scope. On mobile the existing top-brand/bottom-form order stays intact.

## Required fidelity surfaces

- Typography: Spoqa preserved per project preference. Welcome/lockup/tagline hierarchy follows the reference's lower-left composition. No clipping or unwanted text wrapping observed at tested sizes.
- Layout: centered globe above the lower-left identity; no old navy stripe. Right-hand panel screenshot is byte-identical to the current production version at the same viewport after fonts/images load. All seven responsive viewports retain the complete globe and accessible login controls.
- Colors: source light Alt 1 gradient copied verbatim (`#da5b0c`, `#f58220` at 65%, `#ff9d45`) with original white particle opacities. Right-side colors unchanged.
- Assets: original 1100-particle/15-orbit canvas renderer produces pixel-identical output at normalized dimensions. MAPS PNG artwork is reused with a scoped white alpha filter, preserving full bounds and removing its gray background; no substitute logo drawing.
- Copy: existing MAPS service name/tagline retained, with the reference's welcome label. Right-side text, QR control, simulated-demo disclosure and User ID button unchanged.

## Comparison history

1. P2: initial logo treatment produced a white/gray rectangle. Fixed with a dedicated full-bounds white alpha filter on the original MAPS artwork. Verified clean transparent surroundings and complete letters.
2. P2: constrained mobile grid rows collapsed the new branding section. Changed only the mobile grid track sizing to max-content, preserving the existing form styles and scroll container. Verified at 900×500, 390×844 and 320×568; globe is entirely inside its section.
3. Post-fix: full-view and focused comparisons reviewed. No actionable P0/P1/P2 findings remain.

## Verification

- `verify-demo-login-e2e.cjs`: animation/stationary copy, reduced motion, seven responsive viewports, QR keyboard sign-in, User ID sign-in, sessions, logout, Classic recovery and exact account/custom-layout preservation passed.
- Browser comparison: right panel PNG bytes identical to production; normalized globe canvas bytes identical to the original reference renderer.
- Primary interactions and source desktop/mobile captures inspected in the in-app browser.
- Console errors in implementation comparison: none.

final result: passed

## Settings simplification and global trading shortcuts — local, 19 November 2026

### Follow-up: closable popup and sidebar selection, 19 November 2026

- User-requested change: make Settings a popup and match selected category styling to the side menu; then push to `main` while leaving Vercel deployment manual.
- Settings now opens over the current page, with the shared dialog focus trap, a visible X, Escape dismissal and backdrop dismissal. Closing preserves the underlying page. Sidebar and account-menu entry points use the same popup.
- Selected category text/icon color and background share the existing sidebar `--orange` and `--selection` roles, with the same 8 px corner radius; the earlier left selection stripe is removed.
- Visual reference: `/var/folders/rk/6z2z2k495675b0lczq0dlqh80000gp/T/codex-clipboard-3be16a0e-8faf-46e4-9f23-42620bec8ed3.png` (selected Broker menu).
- Desktop/light evidence: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-popup-local.jpg` (1472 × 1000). Narrow/light evidence: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-popup-mobile.jpg` (390 × 844). Both show the close control and selected-category treatment. Viewport overrides were reset after QA.
- In-app browser verified opening, category changes, theme changes, close returning to the same page, and mobile fit. Mac and Windows regression checks passed, including matching computed selection colors, close/Escape behavior, preference persistence, global shortcuts and order drafts.
- Build, Guide and Learning catalogue checks, the account-menu browser suite, and all eight Guide/browser-history/responsive checks passed. Two external TradingView iframe listener errors were recorded from the embedded chart behind the popup; no Settings application error was recorded. Browser regression tests with the chart fixture recorded no application errors.
- General/Trade typography, aligned keycaps, MAPS font/assets and other settings behavior remain as reviewed below. No actionable P0/P1/P2 findings for the popup update.
- `vercel.json` remains unchanged with main-branch auto-deployment disabled. Production deployment is left for the user.

Follow-up final result: passed

**Source visual truth**

- General: `/var/folders/rk/6z2z2k495675b0lczq0dlqh80000gp/T/codex-clipboard-34d09f49-d986-4504-ad67-8867b0f83c3f.png` (1472 × 1328).
- Trade: `/var/folders/rk/6z2z2k495675b0lczq0dlqh80000gp/T/codex-clipboard-322dbf76-0056-4e2a-ac83-dae24cad4924.png` (1338 × 1360).
- This is the requested simpler MAPS adaptation: retain the category sidebar, General/Trade tabs, aligned keycaps, enable checkboxes and reset action. Retain MAPS fonts, colors and application navigation. Include existing MAPS settings and implemented shortcuts rather than copying unavailable reference features.

**Rendered evidence and normalization**

- Local preview: `http://127.0.0.1:4173/`, Settings → Hotkeys.
- General: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-general-qa.jpg`, 1472 × 1328 pixels, matching the General reference viewport.
- Trade: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-trade-qa.jpg`, 1338 × 1207 effective screenshot pixels after a 1338 × 1360 viewport request. All settings content is visible; compare the settings pane rather than treating the different surrounding frame height as visual drift.
- Default desktop captures: `maps-settings-local.jpg` and `maps-settings-trade-local.jpg` in the parent workspace, both 1355 × 1133.
- Narrow/light capture: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-mobile-local.jpg`, 390 × 844.
- Orders window: `/Users/hidupjokowi/Documents/ChatGPT/MAPS Studio 2/maps-settings-orders-local.jpg`.
- Source and implementation images for each dark General/Trade state were opened together in the same comparison input. No raster stretching was used. Reference screenshot density is unspecified; compare layout relationships and readable content rather than claim an exact font-pixel clone.

**Findings and required surfaces**

- No actionable P0/P1/P2 findings within the requested Settings adaptation.
- Typography: existing Spoqa typeface; 22 px headings, 14 px action labels and 12 px supporting text. This intentionally follows MAPS density rather than the larger reference modal typography. Labels, keyboard combinations and descriptions remain legible without clipping.
- Spacing/layout: compact category rail; one content area; General contains Navigation and Workspace groups; Trade contains Buy, Sell and Orders. Consistent right-aligned keycaps and separated rows reproduce the reference hierarchy. Mobile categories scroll horizontally and rows reflow.
- Color/tokens: MAPS orange selection accents replace the reference green. Existing dark/light surface and text tokens are preserved. Supporting text contrast measured 5.51:1 on the dark sidebar surface and 5.55:1 on the light subtle surface; both pass normal-text AA. Native checkbox state and keyboard focus remain visible.
- Images/icons: no new raster artwork is required. Existing MAPS logo, supplied fonts and existing UI icons are reused. Reference social links and other-company branding are intentionally omitted.
- Copy/content: settings categories reflect working MAPS features. Key combinations show the detected platform once. Trade copy explains that windows open over the current page and orders still require review. No unsupported reference hotkeys are advertised.
- Focused comparison: label/checkbox/keycap alignment and General/Trade selection were reviewed in the full-resolution paired images; separate crops were unnecessary because these surfaces remained readable.

**Interactions and checks**

- Build, existing unit suites and whitespace checks passed.
- Browser regression checks passed for macOS and Windows platform mappings: preferences survive reload, reset restores defaults, Buy/Sell/Orders open from ten different pages without navigation, Buy/Sell preserve existing quantity, workspace drafts remain independent, Orders filtering/reset works, search/actions/maximize/save continue to work, and existing dialogs retain keyboard context.
- In-app browser verified Settings categories, General/Trade tabs, Light/Dark theme controls, Orders via Command+O from Settings, Buy via Command+B from Settings, and close controls returning to the same page. Checked 390 px layout and restored the default viewport afterwards.
- In-app browser console errors: none.
- Capture history: an early General capture was found to show Trade; it was recaptured after explicitly selecting and verifying General. This was an evidence-state correction, not a source/UI defect. No visual fix iteration was needed.
- ENERGY 1 / RHYTHM 1 / MOTION 1: restrained preferences screen, grouped rows and no added motion.
- Local-only: no GitHub push or production deployment was performed for this update. Preview remains open for review.

final result: passed

## Research Overview

- Compared the supplied 1282 × 944 dark Research reference with `test-results/research/overview-dark.png` at 1440 × 1000. Compared the content areas side by side at a common scale, excluding the MAPS application chrome.
- The desktop grid places Daily Briefings and account matches beside the Research Feed and report preview. The preview stacks above the feed on narrow screens. Checked desktop, tablet, and narrow screenshots at 1440, 1024, 596, and 390 px. An in-app browser reload confirmed the Publications text fits after widening its control.
- The Market panel spacing, Spoqa typeface, surface tokens, focus outlines, and existing icon set carry through to Research. The reference's numeric preview uses illustrative report data. The layout uses text and MAPS icons. Publication artwork remains in the archive.
- Report cards and the reader omit English and Bahasa Indonesia labels and the Equity, Daily Reports, and Strategy badges. Stock links stay accessible when the title already includes the ticker. Search filters and the Publications menu continue to expose the underlying categories.
- Local preview at `http://127.0.0.1:4173/#research`. The build, repository tests, and Research browser checks passed, including report selection, archive and search, light and dark themes, 31 PDFs, and Stock Detail links.

final result: passed
