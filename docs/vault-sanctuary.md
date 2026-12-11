# Vault Sanctuary — independent encrypted recovery

## Phase I: user-controlled external file (browser/PWA)
Explicit export creates a versioned authenticated encrypted envelope from the existing validated portable dream backup. AES-256-GCM with a 128-bit authentication tag; PBKDF2-HMAC-SHA256 with 600,000 iterations; fresh cryptographic random 16-byte salt and 12-byte nonce on each export. Version, algorithms and iteration count are fixed and authenticated. The passphrase is not persisted. Encryption/decryption use Web Crypto, not a custom cipher. A unique strong passphrase is essential; minimum length alone does not ensure strength.

The user must retain a copy outside app storage (another device, removable storage, or a private cloud folder of their choosing). Download initiation does not prove durable storage. No upload, account registration, automatic cloud backup or key escrow is implemented. Losing the passphrase can make recovery impossible.

Recovery authenticates before parsing the existing strict portable backup schema, then restores missing IDs only with the existing guarded transactional merge. No overwrite, migration, automatic recovery, audio files, or recovery of already lost records. Existing plain JSON exports and Vault Echo remain separate; they are not encrypted by this feature. This does not encrypt the live journal or protect against malicious code, compromised browsers/devices, weak passphrases or plaintext already stored elsewhere. JS strings cannot reliably be zeroised. Native support is explicitly unavailable until verified. v1 encrypted plaintext limit 32 MB UTF-8; larger vaults can still use existing plain export under its existing limits.

## v1 portable wire format
The outer UTF-8 JSON envelope contains format="rem-oracle-encrypted-backup", version=1, kdf="PBKDF2-SHA256", iterations=600000, cipher="AES-256-GCM", and three canonical standard Base64 strings: salt (16 bytes), iv (12 bytes), data (ciphertext followed by the 16-byte authentication tag). Encode the exact passphrase as UTF-8, without trimming or Unicode normalization. Derive 32 bytes using PBKDF2-HMAC-SHA256. AES-GCM additional authenticated data is the exact UTF-8 string `rem-oracle-encrypted-backup|1|PBKDF2-SHA256|600000|AES-256-GCM`. Authenticate before parsing the portable plaintext JSON. Never reuse a salt/nonce pair on export. No production test vector uses fixed randomness.

The fresh-profile browser acceptance at commit 6cdbeecc58d8a5238af1f7a679d7d80a8bdf2c31 passed: all 12 fictional dream identities restored into separate browser storage, with no prior Vault Echo checkpoint. Both exact-head workflows passed. This is browser-profile isolation, not a physical Android recovery or security audit. The newly added Node cipher interoperability test is a separate compatibility gate for future native adapters.

## Release gates
- Full exact-head typecheck, core crypto tests and browser end-to-end test, including altered ciphertext, wrong password, repeat recovery, mismatch confirmation and unchanged existing IDs.
- Existing historical vault upgrades and fresh install recovery; physical Android browser download and storage verification; independent cryptographic/security review.
- No production promotion until reviewed; no claims that an initiated download is a durable backup.

## Phase II (not implemented)
Investigate opt-in, user-selected independent storage provider, encrypted-only uploads and authenticated readback. Design explicit consent, provider authentication, backup retention, revocation/deletion, offline retry, quota and failure handling, without storing a plaintext passphrase or server-side decryption key. Establish cross-device restore and native platform crypto interoperability before making any automation claim. Keep recovery available without a paid subscription. Do not introduce a central plaintext dream database.
