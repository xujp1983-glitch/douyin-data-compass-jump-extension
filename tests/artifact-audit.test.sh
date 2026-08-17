#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -e 'const fs = require("node:fs"); console.log(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).version)' "$ROOT/manifest.json")"
ARCHIVE="$ROOT/releases/创新跳转插件-v${VERSION}.zip"

test -f "$ARCHIVE" || "$ROOT/scripts/package-release.sh" >/dev/null
"$ROOT/scripts/artifact-audit.sh" "$ARCHIVE" WORKTREE

echo "artifact audit test passed"
