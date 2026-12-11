# Vault Sanctuary — independent encrypted recovery

## Phase I: user-controlled external file (browser/PWA)
Explicit export creates a versioned authenticated encrypted envelope from the existing validated portable dream backup. AES-256-GCM with a 128-bit authentication tag; PBKDF2-HMAC-SHA256 with 600,000 iterations; fresh cryptographic random 16-byte salt and 12-byte nonce on each export. Version, algorithms and iteration count are fixed and authenticated. The passphrase is not persisted. Encryption/decryption use Web Crypto, not a custom cipher. A unique strong passphrase is essential; minimum length alone does not ensure strength.

The user must retain a copy outside app storage (another device, removable storage, or a private cloud folder of their choosing). Download initiation does not prove durable storage. No upload, account registration, automatic cloud backup or key escrow is implemented. Losing the passphrase can make recovery impossible.

Recovery authenticates before parsing the existing strict portable backup schema, then restores missing IDs only with the existing guarded transactional merge. No overwrite, migration, automatic recovery, audio files, or recovery of already lost records. Existing plain JSON exports and Vault Echo remain separate; they are not encrypted by this feature. This does not encrypt the live journal or protect against malicious code, compromised browsers/devices, weak passphrases or plaintext already stored elsewhere. JS strings cannot reliably be zeroised. Native support is explicitly unavailable until verified. v1 encrypted plaintext limit 32 MB UTF-8; larger vaults can still use existing plain export under its existing limits.

## Release gates
- Full exact-head typecheck, core crypto tests and browser end-to-end test, including altered ciphertext, wrong password, repeat recovery, mismatch confirmation and unchanged existing IDs.
- Existing historical vault upgrades and fresh install recovery; physical Android browser download and storage verification; independent cryptographic/security review.
- No production promotion until reviewed; no claims that an initiated download is a durable backup.

## Phase II (not implemented)
Investigate opt-in, user-selected independent storage provider, encrypted-only uploads and authenticated readback. Design explicit consent, provider authentication, backup retention, revocation/deletion, offline retry, quota and failure handling, without storing a plaintext passphrase or server-side decryption key. Establish cross-device restore and native platform crypto interoperability before making any automation claim. Keep recovery available without a paid subscription. Do not introduce a central plaintext dream database.
