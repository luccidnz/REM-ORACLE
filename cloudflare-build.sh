#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="REM-ORACLE-TESTER-CHANNEL-v0.1.1.zip"

if [[ -f "$ARCHIVE" ]]; then
  rm -rf REM-ORACLE
  unzip -q "$ARCHIVE"
  cd REM-ORACLE
elif compgen -G "source/part-*" > /dev/null; then
  rm -rf rem_oracle_webcapsule rem-oracle-source.tar.gz
  cat source/part-* | tr -d '\n\r' | base64 -d > rem-oracle-source.tar.gz
  tar -xzf rem-oracle-source.tar.gz
  cd rem_oracle_webcapsule
else
  echo "REM ORACLE source archive is missing." >&2
  exit 2
fi

npm install --no-audit --no-fund
npm run web:build
