#!/usr/bin/env bash
set -euo pipefail

rm -rf rem_oracle_webcapsule rem-oracle-source.tar.gz
cat source/part-* | tr -d '\n\r' | base64 -d > rem-oracle-source.tar.gz
tar -xzf rem-oracle-source.tar.gz

cd rem_oracle_webcapsule
npm install --no-audit --no-fund
npm run web:build
