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
npm install --no-audit --no-fund
npm run web:build

cd "$ROOT"
rm -rf dist
cp -R "$WORKDIR/dist" "$ROOT/dist"
