# Renaissance — Horizon navigation

Candidate stacked on the Living Relics commit 5e6726a923aaa9b5ccab2c14be6e7152c8602a44.

## Acceptance findings

- Prior validation run 50243347077 passed the SQLite inspector, core suite, TypeScript and hosted build. Browser smoke failed at the explicit 50-dream battery shader assertion; no browser exceptions were reported. The actual render profile requested two atmosphere octaves, but the Liminal Veil shader is excluded only at one octave. Battery now requests one octave on both platforms; the original strict browser assertion is retained and reports the mounted shader evidence on failure.
- Prior vault acceptance 50243347091 passed all six historical upgrade cases plus shared candidate build. Prior isolated Android QA 50243347081 passed. Neither constitutes acceptance of this new revision.
- CameraRig previously capped all requested distances at 28 despite the camera fit and zoom controls allowing more. Both platform rigs now respect the calculated distance up to a bounded fraction of the far plane.

## Horizon

Select a dream with a genuine visible relationship, then Explore horizon. Real eligible direct edges are deduplicated, ranked with unvisited destinations first, and limited to three. Their visible reasons and colour come from existing relationships. The native and web hosts share camera-space projection, including behind-camera direction, and space-bounded markers. Travel retains the quiet view; the selected dream remains available through the current-dream header. Normal map controls restore the familiar layout. No new GPU draw calls, assets, storage fields, network requests, paid entitlements, or dream analysis changes.

## Local verification

- Node 24 TS stripping and dependency-free test runner: 312 passing, 0 failing (native codex test file excluded because @noble/ciphers is not installed in the isolated local environment; the earlier exact candidate's CI ran the installed dependency suite).
- Targeted horizon, map, render policy and atmosphere suite: 18 passing.
- Actual generated sky fragments for high, balanced and battery compiled, linked and rendered in Mesa llvmpipe EGL. Battery excludes the Liminal Veil function; high/balanced preserve it.
- Browser script parses. Added actual mounted UI travel/rotation/immersive exit assertions, without weakening prior battery or vault gates.

Full hosted browser, TypeScript, historical vault and new Android APK acceptance must run for this revision. Physical Android performance remains unverified. Release gates in CI-BUDGET-AND-RELEASE-GATES.md still apply.
