# CI budget and release gates

Keep working PRs in draft. Batch related edits, run core tests/typecheck locally when possible, and push a coherent changeset. Draft PRs targeting main run the SQLite inspector, core tests and typecheck only. A skipped hosted or vault step is NOT release acceptance.

## Full release acceptance

1. Freeze the intended candidate SHA. Bring it up to date with main if necessary.
2. Mark the PR ready for review (or manually dispatch both existing workflows on the exact branch). The ready_for_review action explicitly starts full checks even if the event's draft flag is stale; later updates invalidate the previous acceptance. Returning to draft cancels superseded PR runs.
3. Inspect the workflow runs for the exact head SHA. Require the SQLite inspector, core tests, typecheck, hosted build and full browser smoke to execute successfully. Require the shared vault candidate build AND every one of the five historical upgrade jobs to execute successfully, including the current live encrypted baseline. A green workflow with skipped jobs is insufficient.
4. Verify main/base has not changed since acceptance; if it has, update the branch and repeat full checks. Verify the release SHA and target before merging or deploying. This repository's actual branch protection settings must be checked by an administrator; this change does not claim to configure them.
5. Preserve evidence (workflow URLs, SHA, conclusions). Do not promote on failed, cancelled, incomplete or skipped acceptance.

The vault workflow produces one candidate archive for its five upgrade jobs. Each job verifies the archive SHA-256 and source revision before unpacking it; the historical baseline still builds independently. The browser workflow builds separately. The npm cache stores downloaded packages only, not node_modules or vault data. New PR updates cancel obsolete jobs; manual dispatches remain independent. No paid runner, budget or production configuration change is made by this workflow.

If CI budget runs out, stop repeated retries, check billing, and preserve the last fully validated release. Never treat an infrastructure failure as a pass.

## Adoption

This CI-only change is stacked on the frozen Oracle candidate to avoid interrupting its existing acceptance run. It must be reviewed and validated before adoption. The stacked PR targets the feature branch; its own PR event does not target main, so automatic checks may not run until adoption. Use manual workflow dispatch on the CI branch when available, then confirm both full suites before release. Do not merge the frozen application candidate to main merely to activate CI changes.
