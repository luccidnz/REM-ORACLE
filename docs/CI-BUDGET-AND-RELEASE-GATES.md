# CI budget and release gates

Batch related edits locally and keep work in draft. The validation workflow owns PR cancellation. It runs the SQLite inspector, core tests and type check first. Its two reusable workflows start only after validation passes.

| Change on a non-draft PR | Additional work |
| --- | --- |
| Docs, tests, pure map, analysis and insights TypeScript | None |
| Screens, visual components or theme | Browser build and smoke |
| Android-specific changes | Android QA |
| Storage, backup, recovery or vault | Browser and all six historical upgrades |
| Unknown paths, missing diff or release/ branch | All checks |

Mixed changes combine their checks. A draft runs the basic checks. A ready-for-review event requests every check. Subsequent edits invalidate that approval even when the checks are green. The comparison includes deleted paths and both sides of renames. A changed main branch may cause extra checks.

## Before every release

1. Freeze the intended commit on an up-to-date, same-repository branch.
2. Move from draft to ready or manually dispatch REM ORACLE validation on that branch. The individual Android and Vault Guardian manual runs remain available for troubleshooting. Fork PRs cannot run the Android job through this caller.
3. Check the exact source revision, validation steps, hosted browser smoke, Android QA, candidate build and all six historical vault upgrades. Require successful execution of each. A green partial run does not qualify.
4. Verify the base and head have stayed fixed. Record the workflow URL and commit before merging or deploying. Repeat full validation after any changes.

## Adoption

Check required status names before merging. Android and vault jobs are now nested under native and vault in the validation workflow. Retain all existing release requirements. If CI minutes are exhausted, stop retries and preserve the last accepted release.

Run `python3 scripts/test-ci-scope.py` to test the routing policy. Manual runs remain independent of automatic PR cancellation.
