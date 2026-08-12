# Baiying Graphic Rank Jump Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add exact Douyin note navigation to cover and title clicks on the Baiying talent-side graphic ranking page.

**Architecture:** Build a dedicated Baiying graphic response parser and request-generation cache. Resolve clicks from a row-local snapshot against only the current context, require a unique result, and open a canonical `/note/<id>` URL. Keep this path isolated from merchant graphic clipboard fallback and talent TOP20 video state.

**Tech Stack:** Chrome/Edge Manifest V3, plain JavaScript, Node.js `assert`/`vm` tests, shell release audit, real Chrome acceptance.

## Constraints

- Source scope is only `/Users/sunchanghao/浏览器插件/创新跳转插件(7) 2`.
- Do not read or modify `/Users/sunchanghao/Documents/抖音系统`.
- Never open a destination when identity is missing or ambiguous.
- Do not use DOM row position, global scans, clipboard, React/Fiber, player URLs, or media streams.
- Do not change browser permissions or existing ranking behavior.

### Task 1: Establish Baiying API and DOM Contracts

**Files:**
- Modify: `tests/core.test.js`
- Modify: `tests/xhr.test.js`

- [x] Capture the live graphic-rank request pathname, query/body dimensions, and lossless response field structure.
- [x] Add a representative fixture containing graphic ID, title, cover, author, publish time, and unrelated author/product/video IDs.
- [x] Add failing parser tests proving one item produces one graphic record in response order and rejects invalid or non-graphic IDs.
- [x] Add failing interaction tests proving only cover/title clicks on `/talent/graphic/graphic-rank` are claimed.

### Task 2: Implement Dedicated Core Parsing and Matching

**Files:**
- Modify: `core.js`
- Test: `tests/core.test.js`

- [x] Add a strict Baiying graphic-rank URL detector based on the observed API contract.
- [x] Parse each graphic item from its own object scope and build canonical `https://www.douyin.com/note/<id>` records.
- [x] Normalize cover, title, author, and publish time evidence without pulling values from parent or sibling objects.
- [x] Implement current-context unique matching with explicit ambiguity reasons.
- [x] Run `node tests/core.test.js` and confirm all old and new cases pass.

### Task 3: Implement Request Context and Click State Machine

**Files:**
- Modify: `xhr.js`
- Test: `tests/xhr.test.js`

- [x] Add an isolated Baiying graphic context keyed by route, relevant query/body filters, page, and generation.
- [x] Invalidate visible old records at request start and ignore out-of-order responses.
- [x] Limit the click handler to plain left clicks on the current row's cover or title.
- [x] Build row-local evidence and open only one uniquely matched `/note/<id>` record.
- [x] Preserve native behavior and record diagnostics for empty, invalid, stale, or ambiguous matches.
- [x] Run `node tests/xhr.test.js` and confirm existing merchant, talent-video, and product tests remain green.

### Task 4: Regression, Performance, and Packaging Gates

**Files:**
- Modify: `manifest.json`
- Modify: `INSTALL.md`
- Test: existing automated suites and release scripts

- [x] Verify response processing remains URL-gated before clone/parse and does not expand permissions.
- [x] Run `node tests/core.test.js`, `node tests/xhr.test.js`, and `node tests/loader.test.js`.
- [x] Bump the version from `0.0.14` to `0.0.15` only after source tests pass.
- [x] Run syntax checks, `git diff --check`, artifact audit tests, and package-release tests.

### Task 5: Real Chrome Acceptance and Release

**Files:**
- No source changes unless acceptance identifies a root cause.

- [x] Reload the unpacked extension and refresh the correct `/talent/graphic/graphic-rank` page.
- [x] Click different covers and titles; verify each opens its own matching Douyin `/note/<id>` page.
- [x] Change one filter and one page; verify no old record is reused.
- [x] Smoke-test existing merchant, talent TOP20 video, and product behavior through the complete regression suite.
- [x] Commit verified changes, create annotated tag `v0.0.15`, package the ZIP, run a read-only artifact audit against the tag, and record SHA-256.

### Chrome Acceptance Record

- Title click: `7649281197138406011`, Douyin title matched the Jim Kennet ranking row.
- Cover click with empty ranking title: `7669720462696356281`, Douyin author matched the row.
- Different-row title click: `7658301313561808174`, Douyin title matched the JEEPSPIRIT ranking row.
- Page 2 first-row title click: `7667531487570332963`, not present in the page 1 context and title matched.
- After switching to 7 days, a newly visible row opened `7668571479152344042`; the original 1-day view was restored afterward.

## Rollback

If real Chrome acceptance fails, do not create `v0.0.15`. Reload the archived `v0.0.14` source and keep the failed implementation untagged for diagnosis.
