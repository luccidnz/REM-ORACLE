# Phase II checkpoint — fragment vault
Baseline: Vault Guardian v2 production main f1d6a975fcb81845a3b7fa2e49416fdac63af395. Earlier Phase II foundation PR #11 (5629e94) was validated separately; its feature gates and text validation are carried forward on this new branch. Do not merge the stale PR over the recovery fixes.

Source: uploaded deep-research-report (2).md, especially Implementation path and How we build it; complete separate 59 KB master plan referenced by report was unavailable. The following is an implementation proposal, not an assertion that it reproduces the unavailable detailed schema.

## Slice 02
- Default-off features remain default-off. One word or Unicode character is a valid fragment. No fabricated title/analysis.
- Explicit additive phase2_fragments table; no production migration or startup hook.
- Independent versioned text fragment backup contract with exact IDs/timestamps, input bounds, duplicate rejection and non-destructive all-or-nothing restore.
- Injected SQLite interface and serialized operations per adapter; validate records and read back writes inside transaction.
- Actual Node SQLite file persistence test (close and reopen), additive schema preservation of fictional existing dream, conflict and partial-write rollback, concurrent operations.
- Existing DreamRepository, schema version, import/export, erase, release watcher, draft recovery and Vault Guardian left untouched.

## Required gates before enabling anything
- Resolve P0 incident #12 and actual Android Chrome/PWA storage acceptance; do not promote feature builds while unresolved.
- Review assembled baseline schema, backup services, erase lifecycle and migration policy; reconcile with complete Phase II plan if obtained.
- Integrate shared transaction coordinator across fragment/dream repositories and a versioned combined export/restore contract; ensure explicit user deletion/erase removes all fragment copies and preserves existing backup compatibility. No orphaned private data.
- Test native Expo SQLite and actual Android Chrome OPFS; Node SQLite tests do not establish real-device persistence.
- Integrate persistent storage/recovery snapshots, free basic backups and storage-health checks; no automatic overwrite or silent loss.
- Then Morning Sanctuary UI, text/fragment capture, voice lifecycle and Morning Echo routing. Voice attachments, promotion to a full dream, full-vault backup, deletion and visual UI are not implemented in this slice.
- Exact candidate standard validation and historical upgrade acceptance required. No new dependencies, remote telemetry, AI or production activation.

