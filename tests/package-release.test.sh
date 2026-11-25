#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -e 'const fs = require("node:fs"); console.log(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).version)' "$ROOT/manifest.json")"
ARCHIVE="$ROOT/releases/创新跳转插件-v${VERSION}.zip"
PACKAGE_ROOT="innovation-jump-plugin-v${VERSION}"

"$ROOT/scripts/package-release.sh"

test -f "$ARCHIVE"

"$ROOT/scripts/artifact-audit.sh" "$ARCHIVE" WORKTREE

for entry in \
  "$PACKAGE_ROOT/manifest.json" \
  "$PACKAGE_ROOT/loader.js" \
  "$PACKAGE_ROOT/core.js" \
  "$PACKAGE_ROOT/xhr.js" \
  "$PACKAGE_ROOT/images/icon16.png" \
  "$PACKAGE_ROOT/images/icon48.png" \
  "$PACKAGE_ROOT/images/icon128.png" \
  "$PACKAGE_ROOT/INSTALL.md"; do
  unzip -Z1 "$ARCHIVE" | grep -Fx "$entry" >/dev/null
done

if unzip -Z1 "$ARCHIVE" | grep -Eq '(^|/)(\.git|tests|docs)(/|$)'; then
  echo "release archive contains development-only files" >&2
  exit 1
fi

echo "package release test passed"
