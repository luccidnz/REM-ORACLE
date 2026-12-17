#!/usr/bin/env bash
# Assemble the same Expo source for Android, local testers and the hosted export.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$ROOT/REM-ORACLE}"
if [[ -e "$DEST" ]]; then
  echo "Choose a new output directory to protect your existing checkout: $DEST" >&2
  exit 2
fi
ARCHIVE="$ROOT/REM-ORACLE-BRANDED-v0.1.2.zip"
if [[ ! -f "$ARCHIVE" ]]; then
  ARCHIVE="$ROOT/REM-ORACLE-TESTER-CHANNEL-v0.1.1.zip"
fi

mkdir -p "$(dirname "$DEST")"
STAGE="$(mktemp -d "$(dirname "$DEST")/.rem-source.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
unzip -q "$ARCHIVE" -d "$STAGE"
SOURCE="$STAGE/REM-ORACLE"
node "$ROOT/patches/web-mobile-polish.mjs" "$SOURCE"
node "$ROOT/patches/web-icon-hardening.mjs" "$SOURCE"
cp -R "$ROOT/immersion/." "$SOURCE/"
node "$ROOT/patches/shared-connection-acceptance.mjs" "$SOURCE"
rm -f "$SOURCE/assets/audio/tidal-veil.wav" "$SOURCE/assets/audio/mist-forest.wav" "$SOURCE/assets/audio/astral-current.wav"
# The approved signature asset is copied with immersion; never regenerate it.
test -s "$SOURCE/assets/beyond_the_waking_veil.ogg"
mv "$SOURCE" "$DEST"
