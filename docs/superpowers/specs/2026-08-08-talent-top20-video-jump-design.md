# Talent TOP20 Video Jump Design

**Date:** 2026-08-08
**Status:** User-approved design, implemented pending real Chrome acceptance

## Goal

On Compass `达人榜单 -> 短视频带货榜`, open the exact Douyin video when the user clicks either visible video cover, the single-video hover card, or any item in the `+17` TOP20 popover.

The canonical destination is:

```text
https://www.douyin.com/video/<video_id>
```

## Scope

- Apply only on `/shop/chance/rank-talent` when the page exposes `短视频带货榜` and the semantic `TOP20短视频` table column.
- Preserve the native action of the `+17` trigger itself.
- Open successful matches in a new tab.
- Do not change existing content, graphic, or product navigation.
- Do not use React/Fiber state, player media URLs, clipboard state, or a document-wide fallback.

## Correctness Invariants

1. A missing or ambiguous video identity opens nothing.
2. `author_rank` is the only source of talent video IDs.
3. Every video record reads string IDs, titles, and covers only from explicit video scopes; numeric long IDs and product subtrees are rejected.
4. The original API order remains the DOM position; an invalid entry is dropped without shifting later positions.
5. Request path, query, request body, and generation scope each talent context. An older response cannot replace a newer request.
6. A direct click must prove the exact `帐号` value, rank, `TOP20短视频` cell, video position, and matching cover evidence.
7. A Portal click must also prove a live hover binding to the current talent context and matching cover evidence. Single-video cards require an exact title; duplicate covers across rows are rejected.

## Data Flow

```text
author_rank request begins
  -> activate request context and invalidate old hover binding
  -> parse each author row and its ordered video_list
  -> replace context only when request generation is still current

plain left click
  -> verify rank-talent / 短视频带货榜 / TOP20短视频
  -> resolve current DOM row to one API author row
  -> resolve direct or Portal position
  -> verify clicked cover belongs to that exact video
  -> validate canonical video URL
  -> open new tab
```

The hover binding stores its request context, generation, author row, direct-video position or `+17` mode, token, and a ten-second deadline. A new talent request clears it. A new direct or `+17` hover replaces it. Fetch responses and page-created response clones retain the generation assigned when the original request began.

## Failure Behavior

- Missing current context, author row, position, ID, or matching cover: preserve Compass behavior and record diagnostics.
- Clicking `+17`: preserve Compass behavior without preventing the event.
- Old request completes after a new request starts: ignore the old response.
- Old Portal is clicked after hovering another row: reject it when cover evidence does not match the current binding.
- Modified or non-left click: leave untouched.

## Acceptance

- Automated core, XHR, loader, syntax, packaging, and artifact checks pass.
- A real Chrome session reports 20 author rows and 400 videos for a 20-by-20 response.
- Direct videos 1 and 2, a single hover card, and `+17` items 1, 2, and 20 open matching Douyin titles.
- Switching filters or pages does not reuse the previous context.
- Release only after real Chrome acceptance, as `v0.0.14` with an audited ZIP.
