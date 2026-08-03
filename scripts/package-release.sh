#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -e 'const fs = require("node:fs"); console.log(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).version)' "$ROOT/manifest.json")"
PACKAGE_NAME="innovation-jump-plugin-v${VERSION}"
RELEASE_DIR="$ROOT/releases"
ARCHIVE="$RELEASE_DIR/创新跳转插件-v${VERSION}.zip"
STAGING_DIR="$(mktemp -d "${TMPDIR:-/tmp}/innovation-jump.XXXXXX")"
PACKAGE_DIR="$STAGING_DIR/$PACKAGE_NAME"

cleanup() {
  rm -rf "$STAGING_DIR"
}

trap cleanup EXIT

mkdir -p "$PACKAGE_DIR" "$RELEASE_DIR"

for file in manifest.json background_wrapper.js loader.js core.js xhr.js; do
  cp "$ROOT/$file" "$PACKAGE_DIR/$file"
done

cp -R "$ROOT/images" "$PACKAGE_DIR/images"
cp "$ROOT/INSTALL.md" "$PACKAGE_DIR/INSTALL.md"

rm -f "$ARCHIVE"
(
  cd "$STAGING_DIR"
  zip -qr "$ARCHIVE" "$PACKAGE_NAME"
)

echo "$ARCHIVE"
