#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
"$ROOT/scripts/artifact-audit.sh" "$ROOT/releases/创新跳转插件-v0.0.4.zip" v0.0.4

echo "artifact audit test passed"
