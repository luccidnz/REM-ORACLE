# REM ORACLE

Private, cinematic dream-mapping application by Tohunga-Tech.

This repository is the source for the REM ORACLE tester and native Android lanes. The full source is being bootstrapped from the verified v0.1.1 tester-channel checkpoint.

Dream data remains local to the tester's device. The hosted tester channel serves application assets only.

Tester channel: Cloudflare production deploys are enabled from `main`.

Current branded tester checkpoint: v0.1.2.

Mobile web polish checkpoint: onboarding + Dream Map layout/icon hardening.

Global web icon hardening: enabled.

## Working on the app

Run `bash scripts/prepare-source.sh` from this repository to assemble the Expo application in a fresh `REM-ORACLE/` folder. The optional argument selects a different new output folder. The command keeps existing working copies intact.

The branded archive supplies the baseline. The mobile layout and web icon patches reproduce the tester fixes, then `immersion/` supplies reviewed source files using the Expo app's directory structure. Edit those files to update the corresponding screens. The Cloudflare build consumes the same assembled source and applies the existing web-only SQLite worker adaptations before export.
