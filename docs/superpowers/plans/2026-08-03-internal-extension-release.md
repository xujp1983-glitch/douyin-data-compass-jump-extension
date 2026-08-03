# Internal Extension Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a versioned, verified ZIP that colleagues can install in Chrome or Edge through Developer Mode, and preserve the exact source as a Git release.

**Architecture:** Keep runtime source in the repository and generate distributable ZIP files outside version control. A small shell script reads the manifest version, stages only runtime files plus installation instructions, and writes a named archive under `releases/`. A shell test validates the archive layout.

**Tech Stack:** Manifest V3 extension, Node.js JSON validation, POSIX shell, `zip`, `unzip`, Git annotated tags.

## Global Constraints

- Package must install through Chrome and Edge "Load unpacked" after extraction.
- Package must include only extension runtime files, icons, and installation instructions.
- Package version, manifest version, Git commit, and Git annotated tag must all be `0.0.3` / `v0.0.3`.
- `releases/` is generated output and must not be committed.
- Do not modify `/Users/sunchanghao/Documents/抖音系统`.

---

### Task 1: Add reproducible packaging and verification

**Files:**
- Create: `scripts/package-release.sh`
- Create: `tests/package-release.test.sh`
- Create: `INSTALL.md`
- Create: `.gitignore`
- Modify: `manifest.json:4`

**Interfaces:**
- Consumes: `manifest.json` version and runtime files at the repository root.
- Produces: `releases/创新跳转插件-v<version>.zip` containing a single `innovation-jump-plugin-v<version>/` folder.

- [ ] **Step 1: Write the failing archive-layout test**

```bash
"$ROOT/scripts/package-release.sh"
unzip -Z1 "$ARCHIVE" | grep -Fx "innovation-jump-plugin-v${VERSION}/manifest.json"
```

- [ ] **Step 2: Run the test to verify it fails before the script exists**

Run: `bash tests/package-release.test.sh`

Expected: non-zero exit because `scripts/package-release.sh` does not yet exist.

- [ ] **Step 3: Add the packaging script and installation instructions**

The script must stage `manifest.json`, `background_wrapper.js`, `loader.js`, `core.js`, `xhr.js`, `images/`, and `INSTALL.md`, then create the ZIP under `releases/`.

- [ ] **Step 4: Set manifest version to `0.0.3` and ignore generated releases**

Run: `node -e 'JSON.parse(require("node:fs").readFileSync("manifest.json", "utf8")); console.log("manifest json ok")'`

Expected: `manifest json ok`.

- [ ] **Step 5: Run archive and extension checks**

Run: `bash tests/package-release.test.sh && node tests/core.test.js && node -c core.js && node -c xhr.js && git diff --check`

Expected: archive test and core tests pass; syntax and diff checks produce no errors.

### Task 2: Create the version archive

**Files:**
- Create: `releases/创新跳转插件-v0.0.3.zip` (generated, untracked)

**Interfaces:**
- Consumes: successful Task 1 package script.
- Produces: the exact file to send through WeChat.

- [ ] **Step 1: Generate the release archive**

Run: `bash scripts/package-release.sh`

Expected: prints the absolute ZIP path.

- [ ] **Step 2: Inspect archive contents**

Run: `unzip -Z1 releases/创新跳转插件-v0.0.3.zip`

Expected: one top-level folder with runtime files, icons, and `INSTALL.md`; no `.git`, tests, or source-history files.

### Task 3: Preserve the Git release

**Files:**
- Commit all source, test, documentation, and packaging-script changes from Tasks 1-2, excluding `releases/`.

**Interfaces:**
- Consumes: verified source tree and generated archive.
- Produces: one release commit and annotated Git tag `v0.0.3`.

- [ ] **Step 1: Stage release source**

Run: `git add .gitignore INSTALL.md manifest.json core.js xhr.js tests/core.test.js scripts/package-release.sh tests/package-release.test.sh docs/superpowers/plans/2026-08-03-internal-extension-release.md`

- [ ] **Step 2: Create release commit**

Run: `git commit -m "release: package internal extension v0.0.3"`

- [ ] **Step 3: Create annotated release tag**

Run: `git tag -a v0.0.3 -m "Internal Chrome and Edge release v0.0.3"`

- [ ] **Step 4: Verify release state**

Run: `git status --short && git tag --points-at HEAD && git show --stat --oneline HEAD`

Expected: only ignored generated output remains; tag output includes `v0.0.3`; commit shows release source changes.
