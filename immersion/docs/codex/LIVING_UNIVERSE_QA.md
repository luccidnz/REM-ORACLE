# Living Universe — release acceptance
This checklist distinguishes compiled/tested code from visual and native-device acceptance. Test against a disposable browser profile or an explicitly disposable demo vault. Do not clear, seed, replace or erase a real user's vault to test.

## Automated gate
- Source assembly, core regression suite, strict application typecheck and hosted Expo export must pass at the exact candidate commit.
- Hosted export smoke run uses a fresh mobile-sized Chromium context and fictional entries; local server supplies cross-origin isolation for SQLite WASM.
- Browser screenshots are artifacts for human review, not proof that all GPU paths or real devices work.
- Never treat a passing result on an earlier commit as acceptance of the newest commit.

## Manual acceptance
| Area | Exercise | Accept when |
| --- | --- | --- |
| Map identity | Compare 12 distinct dreams before and after restart, and after toggling finish | Shapes and identifying base colours remain recognisable; pin/favourite markings do not change identity |
| Map interaction | Tap, pan, pinch, clear, switch view, open Atlas | Touch targets stay usable; selected dream remains reachable; no jump to an unrelated entry |
| Resonance | Select a connected dream, then another with equal connection score | Pulses start from the newly selected source; only direct neighbours respond; disabled/reduced-motion modes remain readable |
| Constellations | Try all motifs, free/pro, single dream, no matches, and a dense set | Named formations are distinguishable, camera framing reveals members, graph remains usable, limits still apply |
| Portals | Enter, cancel, enter immediately, back, background during transition | One navigation action, no stale overlay, no accidental entry after cancellation |
| Studio | Change theme/material/volume/drift/waves, reload, restore defaults | Preferences persist; free premium locks remain; audio never overrides mute |
| Journal | Filter by date and words, order modes, revisit repeatedly | Filters compose; correct ordering; no immediate repeat when alternatives exist |
| Recording | Type a partial dream, attempt close/back, cancel then save | Entry retained on cancel; only explicit discard loses draft; double tap does not save twice |
| Audio | Start/stop, switch screens, deny microphone, save and reopen | No orphan playback, actionable errors, no overlap between recording and save |
| Reading | Expand symbol evidence and compare related dreams | Claims remain grounded in matched text and local similarity; links open correct entries |
| Archaeology | Empty/single/multiple dreams, older pairs, expand discoveries | Only actual shared motifs, bounded lists, no fake rewards or inaccessible history |
| Vault | Backup/import/erase in disposable profile only | Confirm destructive action; overlapping operations blocked; records survive reload; no schema migration |
| Accessibility | Android TalkBack, font scaling, reduced motion, keyboard-only web | Meaningful labels, no clipped primary actions, no compulsory animation |
| Performance | Midrange Android, flagship Android, mobile Chrome, desktop Chromium | No repeated GPU/context errors; no sustained frame collapse; background scene/audio pause |

## Boundaries
The app's interpretation is reflective, not diagnostic or predictive. The graph's resonance score is a local similarity metric. Local data is not sent to an external analysis service. Existing tier boundaries and stable dream identifiers are preserved. Full native device visual and accessibility acceptance requires real-device testing and must be recorded separately.

## Sound Sanctuary and draft continuity acceptance
- Source assembly regenerates three deterministic 36-second stereo PCM WAV assets from scripts/generate-ambience.mjs, with peak, seam, adjacent-sample and derivative-energy limits. No remote samples or persistent pitched oscillators.
- Local spectral audit of this generator: 95% energy below 530 Hz (Tidal Veil), 718 Hz (Mist Forest), 281 Hz (Astral Current); each below 0.15% energy above 2 kHz. These measurements are not a claim of tinnitus relief or subjective comfort.
- Verify each selection persists, plays at the bounded gain, fades in gently, mutes immediately, and pauses on blur/background and portal entry. Test physical Android speakers and headphones at low volume. Never force sound on or describe it as medical treatment.
- Verify unfinished text is restored after reload, can be deliberately kept for later, and is cleared after successful save or explicit discard. Voice notes are not part of recovery. Keep-for-later is unavailable while a voice recording is attached or active.

## December audio and opening feedback
- Replaces earlier similar filtered-noise presets with independent arrangements: surf breakers, irregular soft forest droplets and low-register changing chord clouds. Prior spectral measurements apply only to the superseded generator.
- The branded opening runs 9,000 ms after image load completes, even in reduced-motion or battery mode. No early skip or quick-mode override; direct deep links retain their navigation state. Verify actual cold Android launch separately.
- Browser acceptance measures splash duration and checks the actual active audio source while switching all three presets, with no simultaneous old source.
