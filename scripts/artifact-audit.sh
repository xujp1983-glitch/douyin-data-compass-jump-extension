#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARCHIVE="${1:?usage: artifact-audit.sh ARCHIVE [GIT_REF|WORKTREE]}"
SOURCE_REF="${2:-WORKTREE}"

test -f "$ARCHIVE"

read_source() {
  local file="$1"
  if [[ "$SOURCE_REF" == "WORKTREE" ]]; then
    cat "$ROOT/$file"
  else
    git -C "$ROOT" show "$SOURCE_REF:$file"
  fi
}

manifest="$(unzip -p "$ARCHIVE" '*/manifest.json')"
test -n "$manifest"
VERSION="$(printf '%s' "$manifest" | node -e 'let input=""; process.stdin.on("data", d => input += d).on("end", () => console.log(JSON.parse(input).version))')"
PACKAGE_ROOT="innovation-jump-plugin-v${VERSION}"

expected_files=()
while IFS= read -r file; do
  [[ -n "$file" ]] && expected_files+=("$file")
done < <(printf '%s' "$manifest" | node -e '
let input = "";
process.stdin.on("data", d => input += d).on("end", () => {
  const manifest = JSON.parse(input);
  const files = new Set(["manifest.json", "core.js", "xhr.js", "INSTALL.md", "images/icon16.png", "images/icon48.png", "images/icon128.png"]);
  if (manifest.background && manifest.background.service_worker) files.add(manifest.background.service_worker);
  for (const script of manifest.content_scripts || []) for (const file of script.js || []) files.add(file);
  console.log([...files].sort().join("\n"));
});')

archive_files=()
while IFS= read -r file; do
  [[ -n "$file" ]] && archive_files+=("$file")
done < <(unzip -Z1 "$ARCHIVE" | sed '/\/$/d' | sort)
expected_entries=()
while IFS= read -r file; do
  [[ -n "$file" ]] && expected_entries+=("$file")
done < <(printf '%s\n' "${expected_files[@]}" | sed "s#^#$PACKAGE_ROOT/#" | sort)

if printf '%s\n' "${archive_files[@]}" | grep -Eq '(^/|(^|/)\.\.?(/|$))'; then
  echo "archive contains an unsafe path" >&2
  exit 1
fi

if zipinfo -l "$ARCHIVE" | awk 'NR > 3 { print substr($1, 1, 1) }' | grep -Eq '^l$'; then
  echo "archive contains a symbolic link" >&2
  exit 1
fi

if [[ "$(printf '%s\n' "${archive_files[@]}")" != "$(printf '%s\n' "${expected_entries[@]}")" ]]; then
  echo "archive file list does not match the release whitelist" >&2
  diff -u <(printf '%s\n' "${expected_entries[@]}") <(printf '%s\n' "${archive_files[@]}") || true
  exit 1
fi

source_manifest="$(read_source manifest.json)"
SOURCE_VERSION="$(printf '%s' "$source_manifest" | node -e 'let input=""; process.stdin.on("data", d => input += d).on("end", () => console.log(JSON.parse(input).version))')"
if [[ "$VERSION" != "$SOURCE_VERSION" ]]; then
  echo "archive manifest version does not match $SOURCE_REF" >&2
  exit 1
fi

for file in "${expected_files[@]}"; do
  cmp -s <(unzip -p "$ARCHIVE" "$PACKAGE_ROOT/$file") <(read_source "$file") || {
    echo "archive file differs from $SOURCE_REF: $file" >&2
    exit 1
  }
done

echo "artifact audit passed: $(shasum -a 256 "$ARCHIVE" | awk '{print $1}')"
