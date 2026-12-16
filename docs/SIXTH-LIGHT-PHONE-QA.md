# Sixth Light — phone-only acceptance
The QA APK is a separately packaged application (com.tohungatech.remoracle.qa), not a production update. Use synthetic dreams only. Do not uninstall, reset or import into the production app. Cloud QA signing may differ across builds; if Android refuses an update, preserve any desired QA fixtures first and remove only REM ORACLE QA, never the production app. No stable signing credential has been provisioned.

## Build gate
- Exact revision passes core, TypeScript, hosted browser smoke, six historical vault upgrades.
- Android QA assembly, Metro export, Gradle release build, package identity and APK signature checks pass.
- Download the artifact from the matching Actions run, extract the ZIP, and confirm SOURCE_REVISION. SHA256SUMS identifies the APK; no production signing claim.

## Phone gate
1. Install the isolated QA APK and open Profile > Native QA laboratory. Run all seven synthetic checks and capture results, including elapsed times. Reopen after force-stop; no private input required.
2. Create two fictional dreams with distinct symbols. Save the first Codex, open the second, update a different association, then unlock again. Verify both survive. A wrong password must not overwrite the copy. Test explicit replacement only with expendable notes.
3. Export the encrypted file, save a copy, reopen from the system file picker, cancel a picker, background during an unlock, and verify notes/passphrase clear where expected. Check the saved file remains readable. Test only synthetic fixtures.
4. Inspect all five astral specimens, then the map at each quality, including selection, zoom, quiet view and reduced motion. Check clipped controls and readable text at normal and large font scales.
5. Listen at low volume to each ambience preset, compare character, mute/resume, and check that audio stops when expected. Comfort is subjective, not a clinical claim.
6. Test launch, journal creation, editing, pin/favourite, search, readings, backup/export and navigation. Use synthetic records only; verify they remain after app restart.
7. Report exact QA revision, Android version, screenshots, and any FAIL rows. No real dream content, passphrases or private logs.
## Limit
Native QA panel checks crypto primitives, secure RNG, temporary SQLite transactions and file readback. It does not certify the real Codex storage flow, external sharing, physical GPU, audio comfort, or production upgrades. No live promotion until separately accepted.
