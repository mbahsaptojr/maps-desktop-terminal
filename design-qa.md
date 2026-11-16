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
