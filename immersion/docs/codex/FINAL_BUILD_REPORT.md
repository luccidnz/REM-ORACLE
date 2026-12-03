# REM ORACLE Mystical Immersion Pass

3 December 2026 · branded v0.1.2 tester base · Android application ID `com.tohungatech.remoracle`

## What changed

| Surface | Implementation |
| --- | --- |
| Boot and onboarding | The approved portrait opens the vault. A segmented progress rail accompanies the 9.8-second ritual, with a shorter path in settings. Three illustrated chapters introduce the dream universe, device privacy and reflective interpretation. |
| Dream Map | Emotion-coloured orbs, lucid rings, depth-distributed stars, an aurora ribbon and softly arched relationship threads use the existing interactive 3D renderer. Timeline dates and constellation counts describe the active projection. The empty map leads directly to recording a fragment. |
| Journal, recording and detail | Mood seals connect saved entries, focused orbs and individual readings. A cropped horizon frames dream entry, while the dreamer's words and the Local Oracle's reading have distinct sections. |
| Insights | Oracle threads, recurring symbols, relative theme weights and an oldest-to-newest intensity chart show patterns derived from the vault. Sparse histories receive specific guidance. |
| Profile and Settings | The horizontal wordmark and avatar share a horizon. Four palette previews show the available atmospheres. Quality, accessibility, backup and tester controls retain their existing actions. |
| Pro | The gold-framed emblem introduces the benefits of a longer dream history, map exploration, voice notes and local exports. The tester unlock remains device-local. |

## Files and performance

The reviewable Expo sources are under `immersion/app`, `immersion/src` and `immersion/assets/branding`. The build assembles them over the branded archive and existing tester fixes. The lockfile and Expo config pin compatible native modules and use the splash-screen config plugin.

The shared work includes `VeilHeader`, `MoodSeal`, `useReducedMotionPreference`, shared orb and thread maths, and updates to Screen, GlassCard, OracleButton, StatCard, TagPill, EmptyState and the tab bar. A 20 KB atmospheric crop is reused across the app. The map batches relationship arcs, caps travelling pulses by quality and pauses its render loop when its screen is inactive. The existing map coordinates, vault schema, deterministic interpretation engine and entitlement matrix continue to drive the UI.

## Validation

| Gate | Result |
| --- | --- |
| npm install, npm run typecheck | Passed |
| npm run validate | 47 tests passed and 43 architecture checks passed |
| npx expo install --check, npx expo-doctor | SDK package versions aligned and all 21 Doctor checks passed |
| bash cloudflare-build.sh | Hosted web export passed, including branding checks and verification of the 621,492-byte SQLite WASM |
| Chromium, 360 × 800 | Checked the ritual, all three chapters, empty map, dream entry, reading, reload persistence, Journal, Insights, Profile and Settings. Confirmed the title is visible over the hero artwork. Opened Pro from the Timeline gate, unlocked tester Pro, selected Timeline and Ember Gate and loaded the 12-dream demo. Diagnostics reported 12 nodes and seven threads. A separate reduced-motion run tapped the first visible orb and opened its matching dream. |
| Chromium, 1280 × 800 | Checked populated Journal and Profile. Browser checks detected no horizontal overflow or uncaught page errors in the tested flows. |
| Android | Expo prebuild, native Hermes export and Gradle assembleRelease passed. The standalone internal tester APK contains the JavaScript bundle and native binaries for four ABIs. Android build tools verified its v2 signature, application ID and versionCode 3. |

Physical-device frame timing, microphone recording and playback, purchases through a live store and iOS device behaviour were outside the exercised runtime checks. Browser QA used a disposable vault with synthetic dreams.

## Internal Android tester

Package version 0.1.2. The APK is debug-key signed for internal distribution. Device launch and microphone tests require a handset.

- Artifact: `REM-ORACLE-v0.1.2-Immersion-Tester.apk`
- SHA-256: `6cc37eb38ae81c63477c225950a86add450ee3b2b2d26849f86139b704a58100`
- ADB install: `adb install -r REM-ORACLE-v0.1.2-Immersion-Tester.apk`
