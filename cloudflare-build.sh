#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="REM-ORACLE-TESTER-CHANNEL-v0.1.1.zip"
ROOT="$(pwd)"

if [[ -f "$ARCHIVE" ]]; then
  rm -rf REM-ORACLE
  unzip -q "$ARCHIVE"
  WORKDIR="$ROOT/REM-ORACLE"
elif compgen -G "source/part-*" > /dev/null; then
  rm -rf rem_oracle_webcapsule rem-oracle-source.tar.gz
  cat source/part-* | tr -d '\n\r' | base64 -d > rem-oracle-source.tar.gz
  tar -xzf rem-oracle-source.tar.gz
  WORKDIR="$ROOT/rem_oracle_webcapsule"
else
  echo "REM ORACLE source archive is missing." >&2
  exit 2
fi

cd "$WORKDIR"

# Inject the real Tohunga Tech mark supplied for REM ORACLE.
mkdir -p assets/branding public
cp "$ROOT/branding/tohunga-tech-logo.png" assets/branding/tohunga-tech-logo-placeholder.png
cp "$ROOT/branding/tohunga-tech-logo.png" public/tohunga-tech-logo.png

# Replace the first onboarding icon shell with the real Tohunga Tech logo.
node <<'NODE'
const fs = require('fs');
const p = 'app/onboarding.tsx';
let src = fs.readFileSync(p, 'utf8');

src = src.replace(
  "import { Pressable, StyleSheet, Text, View } from 'react-native';",
  "import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';"
);

src = src.replace(
  "<View style={styles.iconShell}><Ionicons name={page.icon} size={72} color={colours.violetBright} /></View>",
  "<View style={styles.iconShell}>{index === 0 ? (Platform.OS === 'web' ? <img src=\"/tohunga-tech-logo.png\" alt=\"Tohunga Tech\" style={{ width: 160, height: 160, objectFit: 'contain', borderRadius: 28, display: 'block' }} /> : null) : <Ionicons name={page.icon} size={72} color={colours.violetBright} />}</View>"
);

src = src.replace(
  "iconShell: { width: 156, height: 156, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(157,92,255,0.12)', borderWidth: 1, borderColor: colours.borderStrong, marginBottom: spacing.xl },",
  "iconShell: { width: 172, height: 172, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(5,10,20,0.44)', borderWidth: 1, borderColor: colours.borderStrong, marginBottom: spacing.xl },\n  logoImage: { width: 160, height: 160, borderRadius: 28 },"
);

if (!src.includes("Platform.OS === 'web'") || !src.includes('tohunga-tech-logo.png')) {
  throw new Error('Failed to patch onboarding Tohunga Tech logo');
}
fs.writeFileSync(p, src);
NODE

# Expo SDK 57 / Reanimated 4.5.1 require the SDK-compatible Worklets 0.10.x line.
node -e "const fs=require('fs');const p=require('./package.json');p.dependencies['react-native-worklets']='0.10.1';fs.writeFileSync('package.json', JSON.stringify(p,null,2)+'\\n')"

# The dependency-free Node core build uses explicit .js ESM specifiers. Metro resolves the
# original TypeScript source directly, so normalize only relative source imports for web export.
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

# Expo SQLite web's default AccessHandlePoolVFS is single-instance and fails when a stale
# Chrome tab/custom-tab worker still owns OPFS sync handles. Use wa-sqlite's cooperative
# multi-tab VFS for the hosted tester only; native Android still uses expo-sqlite normally.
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
  const before = fs.readFileSync(file, 'utf8');
  let after = before.replace(
    "import { AccessHandlePoolVFS } from './wa-sqlite/AccessHandlePoolVFS';",
    "import { OPFSCoopSyncVFS } from './wa-sqlite/OPFSCoopSyncVFS';"
  );
  after = after.replaceAll('AccessHandlePoolVFS', 'OPFSCoopSyncVFS');
  if (after === before || after.includes('AccessHandlePoolVFS')) {
    throw new Error(`Could not switch expo-sqlite web VFS in ${file}`);
  }
  if (!after.includes('OPFSCoopSyncVFS.create')) {
    throw new Error(`Cooperative VFS create call missing in ${file}`);
  }
  fs.writeFileSync(file, after);
}
NODE

# Expo SQLite 57 imports its WASM asset from inside the web worker. On static SPA hosting,
# that generated asset URL can fall through to index.html. Pin the worker to a real root asset
# and ship the exact WASM binary from the installed matching expo-sqlite package.
mkdir -p public
cp node_modules/expo-sqlite/web/wa-sqlite/wa-sqlite.wasm public/wa-sqlite.wasm
node <<'NODE'
const fs = require('fs');
for (const file of [
  'node_modules/expo-sqlite/web/worker.ts',
  'node_modules/expo-sqlite/web/worker.js',
]) {
  if (!fs.existsSync(file)) continue;
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(
    /(?:\/\/ @ts-expect-error wasm module is not typed\s*)?import wasmModule from ['"]\.\/wa-sqlite\/wa-sqlite\.wasm['"];?/,
    "const wasmModule = '/wa-sqlite.wasm';"
  );
  if (after === before) {
    throw new Error(`Could not patch expo-sqlite WASM URL in ${file}`);
  }
  fs.writeFileSync(file, after);
}
NODE

# Make the WASM response explicit under Cloudflare Pages.
cat >> public/_headers <<'EOF'

/wa-sqlite.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000, immutable
EOF

npm run web:build

# Expo export does not reliably carry arbitrary public files into dist in this setup.
# Copy the real Tohunga Tech mark into the final publish directory explicitly.
cp "$ROOT/branding/tohunga-tech-logo.png" dist/tohunga-tech-logo.png

# Refuse deployment unless the emitted logo is a real PNG.
node <<'NODE'
const fs = require('fs');
const p = 'dist/tohunga-tech-logo.png';
if (!fs.existsSync(p)) throw new Error('dist/tohunga-tech-logo.png is missing');
const b = fs.readFileSync(p);
const magic = [...b.subarray(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('');
if (magic !== '89504e470d0a1a0a') {
  throw new Error(`Invalid PNG magic bytes: ${magic}`);
}
console.log(`REM ORACLE Tohunga Tech logo verified: ${magic} (${b.length} bytes)`);
NODE

# Refuse deployment unless the emitted SQLite WASM is actually a WebAssembly binary.
node <<'NODE'
const fs = require('fs');
const p = 'dist/wa-sqlite.wasm';
if (!fs.existsSync(p)) throw new Error('dist/wa-sqlite.wasm is missing');
const b = fs.readFileSync(p);
const magic = [...b.subarray(0, 4)].map(x => x.toString(16).padStart(2, '0')).join('');
if (magic !== '0061736d') {
  throw new Error(`Invalid WASM magic bytes: ${magic}`);
}
console.log(`REM ORACLE SQLite WASM verified: ${magic} (${b.length} bytes)`);
NODE

cd "$ROOT"
rm -rf dist
cp -R "$WORKDIR/dist" "$ROOT/dist"
