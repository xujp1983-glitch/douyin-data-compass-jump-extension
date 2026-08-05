# Restore Graphic Work Jump Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore title-click navigation from the Compass graphic ranking table to the exact corresponding Douyin note, including repeated clicks on different rows.

**Architecture:** Keep network-derived records as the primary path when an exact record is available. For the graphic ranking fallback, scope a temporary capture to the current click token and current row, trigger that row's real copy control, capture the exact value passed by the page to `navigator.clipboard.writeText`, validate it as a 12-24 digit work ID, and open `https://www.douyin.com/note/<ID>`. Do not read stale clipboard contents or scan tooltips/document body.

**Tech Stack:** Chrome/Edge Manifest V3, plain JavaScript, Node.js `assert`/`vm` tests, shell release audit, Chrome Computer Use acceptance testing.

## Global Constraints

- Source scope is only `/Users/sunchanghao/浏览器插件/创新跳转插件(7) 2`.
- Do not read or modify `/Users/sunchanghao/Documents/抖音系统`.
- Success means correct navigation; preventing an empty tab alone is not success.
- A click may open only the ID emitted by the copy control in that same row and click token.
- A new click cancels the previous capture; stale writes and non-ID clipboard writes are rejected.
- Existing short-video ranking navigation must remain working.
- Release only after automated tests and real Chrome acceptance both pass.

## Root-Cause Evidence

- `v0.0.4` could appear to work by scanning global tooltip/body content, but that could select another row's ID.
- `v0.0.5` removed unsafe global matching and changed injection/caching behavior; `v0.0.6` restored injection fallback.
- `v0.0.7` made `copyElement.click()` synchronous, but the fallback still depended on reading the clipboard afterward.
- On the current Chrome page, clicking the first graphic title caused the page to call `navigator.clipboard.writeText("7665985628362263739")`.
- The plugin then reported `dom_copy_id_not_found`, proving the correct ID crossed the page's clipboard-write boundary but was lost by the subsequent clipboard-read strategy.

---

### Task 1: Add Scoped Clipboard-Write Capture Tests

**Files:**
- Modify: `tests/xhr.test.js`

**Interfaces:**
- Consumes: existing click harness, row/copy mocks, `window.__doudianJumpAssistant.getState()`.
- Produces: failing tests for `navigator.clipboard.writeText` capture and click-token isolation.

- [x] **Step 1: Extend the clipboard mock with `writeText(value)`**

Store every write value and allow a copy control to call `navigator.clipboard.writeText("7665985628362263739")`.

- [x] **Step 2: Add the exact-row success test**

Click a graphic title whose row copy control writes `7665985628362263739`; assert exactly one opened URL equals `https://www.douyin.com/note/7665985628362263739`.

- [x] **Step 3: Add concurrency and rejection tests**

Assert a delayed write from click 1 cannot win after click 2 starts, click 2 opens only its own ID, and values such as `作者名称` or an 11-digit number never open a URL.

- [x] **Step 4: Run the tests and confirm failure**

Run: `node tests/xhr.test.js`

Expected: FAIL because the current implementation only polls `readText()` and does not observe `writeText(value)`.

### Task 2: Implement the Current-Click Write Boundary

**Files:**
- Modify: `xhr.js`
- Test: `tests/xhr.test.js`

**Interfaces:**
- Produces: `installClipboardWriteHook()` and a single active capture `{ clickToken, deadline, onId }`.
- Consumes: `extractGraphicIdFromText`, `extractLongIdFromText`, `recordFromGraphicId`, `openTarget`.

- [x] **Step 1: Wrap `navigator.clipboard.writeText` once**

The wrapper must forward the original call unchanged. Before forwarding, it checks the active capture, validates the value, clears the capture, and sends the ID to that capture's callback.

- [x] **Step 2: Arm capture immediately before `copyElement.click()`**

Bind the capture to the current click token and a short deadline. Trigger only the leaf copy control found inside the current row.

- [x] **Step 3: Open the exact note from the captured argument**

On a valid captured ID, build the record with `recordFromGraphicId(id, "dom_copy_write_id")`, update diagnostics, and call `openTarget(record)`.

- [x] **Step 4: Keep clipboard-read polling only as a compatibility fallback**

The write argument path wins immediately. Clipboard reads may run only for browsers/pages that do not call `writeText`; they must retain the per-click baseline and token checks.

- [x] **Step 5: Run focused tests**

Run: `node tests/xhr.test.js`

Expected: PASS, including exact-row, double-click, delayed-write, and invalid-write cases.

### Task 3: Protect Existing Navigation and Release Gates

**Files:**
- Modify: `manifest.json`
- Modify: `INSTALL.md`
- Test: `tests/core.test.js`
- Test: `tests/loader.test.js`
- Test: `tests/artifact-audit.test.sh`
- Test: `tests/package-release.test.sh`

**Interfaces:**
- Produces: next patch version and audited ZIP.

- [x] **Step 1: Run the full suite before versioning**

Run: `node tests/core.test.js && node tests/xhr.test.js && node tests/loader.test.js`

Expected: all pass.

- [x] **Step 2: Bump the patch version and installation filenames**

Update `manifest.json` and `INSTALL.md` to the next patch version only after focused tests pass.

- [x] **Step 3: Build and audit the artifact**

Run: `tests/artifact-audit.test.sh && tests/package-release.test.sh && git diff --check`

Expected: artifact audit, package release test, and whitespace check all pass.

### Task 4: Real Chrome Acceptance

**Files:**
- No source edits unless acceptance exposes a new root cause.

**Interfaces:**
- Consumes: unpacked extension loaded from the repository root.
- Produces: observed Douyin note URLs for two different ranking rows.

- [x] **Step 1: Reload the unpacked extension and refresh Compass**

Confirm Chrome displays the new manifest version.

- [x] **Step 2: Click graphic row 1 title**

Record the ID emitted to `writeText` and assert the opened tab URL is exactly `https://www.douyin.com/note/<that ID>`.

- [x] **Step 3: Return and click graphic row 2 title**

Assert the second opened URL uses row 2's different ID and never reuses row 1's ID.

- [x] **Step 4: Re-check a short-video ranking title**

Assert the existing video path still opens the matching `/video/<ID>` URL.

### Task 5: Commit and Tag the Verified Release

**Files:**
- Commit only the scoped source, tests, docs, and version files.

**Interfaces:**
- Produces: one verified commit, annotated version tag, and distributable ZIP checksum.

- [x] **Step 1: Review the final diff and repository status**

Run: `git diff --check && git status --short`

- [ ] **Step 2: Commit the verified implementation**

Use a commit message describing restored graphic navigation via scoped clipboard-write capture.

- [ ] **Step 3: Create the annotated version tag after Chrome acceptance passes**

Do not tag a build that only passes unit tests.

- [ ] **Step 4: Run read-only artifact audit against the tagged commit**

Record the ZIP path and SHA-256 for distribution.
