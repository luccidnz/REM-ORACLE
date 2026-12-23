# Phase II development checkpoint

Baseline: bd8142691ecc114d862eeeb0b08d41d9b2f1d51e (143 core tests, browser integration and ARM64 QA passed for its exact source tree). Physical Android runtime, notification delivery and sustained performance remain open.

Recovery protocol: inspect main, this branch and open PRs before writing; use exact expected head SHA for updates; commit small slices; inspect CI for exact candidate; do not merge until required gates pass; confirm Cloudflare canonical deployment independently. Never discard vault data or overwrite drafts. A disconnected call may have succeeded: read back refs before retrying.

Research truth check: the uploaded deep-research-report (2).md was read in full. Its sequence is repository truth check → feature flags → fragment storage → Morning Sanctuary → voice lifecycle → Morning Echo deep-link → entity model → deterministic extraction → Personal Symbol Lexicon → fingerprints → evidence drawer → Dream Echoes. The linked separate 59 KB master-plan file was not available; do not assume its detailed schema or acceptance criteria.

Slice 01: default-off dependency-aware capability gates and independent one-word fragment text validation, with five regression tests. No UI wiring, storage, migrations, permissions, new dependencies, backup changes, or production rollout. Existing full-dream validator remains unchanged. Repository source is assembled from a base ZIP plus immersion overlay; validate assembled source, not overlay alone.

Next: obtain exact detailed master plan if available; inspect assembled SQLite database schema and backup/restore paths; implement additive fragment persistence and export/restore compatibility before enabling capture UI. Do not activate flags until storage, privacy, deletion, migration, recovery and accessibility acceptance are demonstrated. Native voice and notification routing remain separate later gates.
