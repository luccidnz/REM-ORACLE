#!/usr/bin/env bash
set -euo pipefail

ROOT="$(pwd)"
# Embed the exact hosted revision for tester diagnosis, not private user data.
export EXPO_PUBLIC_REM_ORACLE_BUILD="${CF_PAGES_COMMIT_SHA:-$(git rev-parse HEAD 2>/dev/null || printf local)}"
BUILD_DIR="$(mktemp -d "$ROOT/.rem-web.XXXXXX")"
trap 'rm -rf "$BUILD_DIR"' EXIT
WORKDIR="$BUILD_DIR/REM-ORACLE"
bash "$ROOT/scripts/prepare-source.sh" "$WORKDIR"
cd "$WORKDIR"

# The dependency-free Node core build uses explicit .js ESM specifiers. Metro resolves
# the original TypeScript source directly, so normalize only relative source imports.
node <<'NODE'
const fs = require('fs');
const path = require('path');

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) {
      const before = fs.readFileSync(full, 'utf8');
      const after = before.replace(/(['"])(\.\.?\/[^'"]+?)\.js\1/g, '$1$2$1');
      if (after !== before) fs.writeFileSync(full, after);
    }
  }
}
for (const dir of ['src', 'app']) if (fs.existsSync(dir)) walk(dir);
NODE

npm install --no-audit --no-fund

# Hosted-web-only SQLite VFS hardening. Native Android keeps normal expo-sqlite.
cp "$ROOT/patches/OPFSCoopSyncVFS.js" node_modules/expo-sqlite/web/wa-sqlite/OPFSCoopSyncVFS.js
node <<'NODE'
const fs = require('fs');
const p = 'node_modules/expo-sqlite/web/wa-sqlite/OPFSCoopSyncVFS.js';
let src = fs.readFileSync(p, 'utf8');
src = src
  .replace("from '../FacadeVFS.js'", "from './FacadeVFS.js'")
  .replace("from '../VFS.js'", "from './VFS.js'");
fs.writeFileSync(p, src);
NODE

node <<'NODE'
const fs = require('fs');
for (const file of [
  'node_modules/expo-sqlite/web/worker.ts',
  'node_modules/expo-sqlite/web/worker.js',
]) {
  if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');

  src = src.replace(
    "import { AccessHandlePoolVFS } from './wa-sqlite/AccessHandlePoolVFS';",
    "import { OPFSCoopSyncVFS } from './wa-sqlite/OPFSCoopSyncVFS';"
  );
  src = src.replaceAll('AccessHandlePoolVFS', 'OPFSCoopSyncVFS');

  src = src.replace(
    /(?:\/\/ @ts-expect-error wasm module is not typed\s*)?import wasmModule from ['"]\.\/wa-sqlite\/wa-sqlite\.wasm['"];?/,
    "const wasmModule = '/wa-sqlite.wasm';"
  );

  if (!src.includes('OPFSCoopSyncVFS.create')) {
    throw new Error(`Cooperative VFS patch missing in ${file}`);
  }
  if (!src.includes("const wasmModule = '/wa-sqlite.wasm'")) {
    throw new Error(`Stable WASM URL patch missing in ${file}`);
  }
  fs.writeFileSync(file, src);
}
NODE

mkdir -p public
cp node_modules/expo-sqlite/web/wa-sqlite/wa-sqlite.wasm public/wa-sqlite.wasm
cat >> public/_headers <<'EOF'

/wa-sqlite.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000, immutable
EOF

npm run web:build

# The web UI deliberately addresses the approved brand art through stable /branding URLs.
mkdir -p dist/branding
cp assets/branding/rem-oracle-emblem.png dist/branding/
cp assets/branding/rem-oracle-icon-mark.png dist/branding/
cp assets/branding/rem-oracle-lockup-horizontal.png dist/branding/
cp assets/branding/rem-oracle-lockup-square.png dist/branding/
cp assets/branding/rem-oracle-splash-portrait.png dist/branding/
cp assets/branding/rem-oracle-icon.png dist/branding/
cp assets/branding/rem-oracle-adaptive.png dist/branding/
cp assets/branding/rem-oracle-favicon.png dist/branding/

node <<'NODE'
const fs = require('fs');

const pngs = [
  'dist/branding/rem-oracle-emblem.png',
  'dist/branding/rem-oracle-lockup-horizontal.png',
  'dist/branding/rem-oracle-lockup-square.png',
  'dist/branding/rem-oracle-splash-portrait.png',
  'dist/branding/rem-oracle-icon.png',
  'dist/branding/rem-oracle-adaptive.png',
  'dist/branding/rem-oracle-favicon.png',
];

for (const p of pngs) {
  if (!fs.existsSync(p)) throw new Error(`Missing published branding asset: ${p}`);
  const b = fs.readFileSync(p);
  const magic = [...b.subarray(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('');
  if (magic !== '89504e470d0a1a0a') throw new Error(`Invalid PNG: ${p} (${magic})`);
}

const wasm = fs.readFileSync('dist/wa-sqlite.wasm');
const wasmMagic = [...wasm.subarray(0, 4)].map(x => x.toString(16).padStart(2, '0')).join('');
if (wasmMagic !== '0061736d') throw new Error(`Invalid SQLite WASM: ${wasmMagic}`);

console.log('REM ORACLE v0.1.2 branding assets verified');
console.log(`REM ORACLE SQLite WASM verified: ${wasmMagic} (${wasm.length} bytes)`);
NODE

cd "$ROOT"
rm -rf dist
cp -R "$WORKDIR/dist" "$ROOT/dist"
