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
npm run web:build

cd "$ROOT"
rm -rf dist
cp -R "$WORKDIR/dist" "$ROOT/dist"
