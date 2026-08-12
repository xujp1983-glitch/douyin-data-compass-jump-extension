# Baiying Graphic Rank Jump Design

**Date:** 2026-08-12
**Status:** User-approved

## Goal

On `巨量百应达人身份 -> 电商罗盘 -> 图文 -> 图文榜单`, open the exact Douyin graphic work when the user clicks either the work cover or title.

The canonical destination is:

```text
https://www.douyin.com/note/<graphic_id>
```

## Scope

- Apply only on `/talent/graphic/graphic-rank`.
- Make the graphic cover and title clickable; leave other row controls untouched.
- Open a verified match in a new tab.
- Preserve all merchant Compass, talent TOP20 video, product, and existing graphic navigation behavior.
- Add no browser permission and no non-Compass host access.

## Correctness Invariants

1. A missing or ambiguous graphic identity opens nothing.
2. The current Baiying graphic-rank response is the only source of graphic IDs.
3. A click must prove that its DOM row and API record agree within the current route, filter, page, and request generation.
4. Matching may use the current row's cover, title, author, and publish time; no document-wide lookup or DOM ordinal may decide the destination.
5. Old and out-of-order responses cannot replace the current context.
6. Only a 12-24 digit graphic ID can produce `/note/<id>`; author, product, video, user, and share identifiers are rejected.
7. Existing click behavior remains unchanged when the extension cannot establish a unique match.

## Data Flow

```text
graphic-rank request begins
  -> normalize route, query, body, page, filters, and request generation
  -> parse each graphic item without merging parent or sibling data
  -> replace the active Baiying graphic context only if generation is current

plain left click on cover/title
  -> verify /talent/graphic/graphic-rank
  -> locate the current table row
  -> build a row-local snapshot
  -> require one unique API record in the active context
  -> validate canonical /note/<graphic_id>
  -> open a new tab
```

## Matching Policy

- Prefer a normalized cover match within the current context.
- Use exact normalized title, author, and publish time as corroborating evidence and disambiguators.
- A title-only match is allowed only when it is unique in the current context.
- Duplicate covers, duplicate titles, missing IDs, or conflicting evidence fail closed.
- Do not read React/Fiber state, clipboard contents, row positions, or another row's DOM.

## Failure Behavior

- Empty cache, unsupported response, invalid ID, or ambiguous match: preserve Compass behavior and record diagnostics.
- Old response completes after a newer request starts: ignore it.
- Filter, date, sort, keyword, or page changes: hide previous records while the replacement request is pending.
- Modified click, non-left click, or click outside cover/title: leave untouched.

## Acceptance

- Automated parser and interaction tests prove current-context isolation, out-of-order response rejection, ambiguity rejection, and preservation of existing features.
- Real Chrome acceptance covers at least two different Baiying graphic rows and confirms each opened Douyin note corresponds to the clicked row.
- A filter or page change does not reuse the previous result.
- Release as `v0.0.15` only after automated tests and real Chrome acceptance pass.
