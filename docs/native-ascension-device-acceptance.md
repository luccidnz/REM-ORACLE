# REM ORACLE native Ascension device acceptance

## Known build

GitHub Actions run 49705411813 passed package identity, ARM64-only libraries, embedded JS bundle and QA debug-signing checks. Artifact 16958351458 contains the APK; source revision 49e4dd714e7f67a5a1ce3e412bcd4bbe4ae1c86e. This is an intermediate Sprint 9 build, not the latest candidate. No physical device result is established.

## Safety boundaries

- Install only the separate QA package com.tohungatech.remoracle.qa; never remove or clear the live tester or another app to make this work.
- Record model, Android version, APK SHA-256, and source revision. Retain the QA diagnostics artifact separately.
- Use fictional dreams and voice notes. Do not copy private tester dreams to QA, upload their contents, or send them with logs.
- Native encrypted external backup is not established. Existing JSON exports exclude audio and are not encrypted; use fictional data only. No production release or signing key is involved.

## First device pass

| Check | Procedure | Expected |
| --- | --- | --- |
| Offline install/boot | Install APK, disable networking, open | Embedded app starts without Metro or network |
| Opening | Measure branded opening in foreground; background halfway and return | About 9 seconds visible, no stuck screen |
| Single entry | Save fictional title and text; close, reopen; force stop and reopen; reboot and reopen | Same title, content and identity; no duplicates |
| Draft | Enter unfinished text, leave, force stop, reopen entry | Local recovery remains available |
| Flags | Pin/favourite fictional record, restart | Flags preserved |
| Voice | Record fictional audio, save, replay; leave reading | Playback pauses on background/navigation; reference persists |
| External recovery | Export fictional JSON, locate independent file, restore missing records into another disposable installation | Existing entries retained, no duplicates, voice notes excluded |
| Sound | Start at lowest available gain; try each preset, mute immediately if uncomfortable | Distinct sounds; mute and background stop playback |
| Map | Test orbit, pinch, selecting, recentering, material choices, reduced motion, portrait/landscape | Usable navigation; no clipping, no renderer failures |
| Larger fixture | Import a known fictional 50-dream fixture only into QA; sample frame intervals with diagnostics | All eligible records retained; report actual device measurements |
| Cold restart | Repeat after an extended idle period without clearing storage | Records still present; no assumptions about long-term durability |

Report PASS / FAIL / NOT RUN for each item, with exact revision and steps. Record actual observed frame intervals and subjective audio/visual impressions separately. Never infer the cause of the earlier tester incident from a successful QA run. Do not release on an earlier revision's evidence.

## Native export verification (Sprint 15 staging)
The candidate verifies temporary JSON readback before opening the share sheet, removes its own failed temporary output, and explicitly reports that an independent external copy is not confirmed. Test this with fictional data on physical hardware, including cancellation, low storage and share failure. A successful share request does not imply a saved external file. Do not assume cache files are encrypted or durable. Native encrypted backup remains outstanding.
