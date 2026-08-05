# Product Image Jump Design

**Date:** 2026-08-06
**Status:** User-approved design, pending implementation

## Goal

When a user clicks the product image in the `关联商品` column of a Compass content ranking table, open a new tab for that exact product on `haohuo.jinritemai.com`.

For product ID `3815426820988338493`, the required target is:

```text
https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other
```

The behavior applies to every Compass content ranking table that exposes a semantic `关联商品` column, including graphic and video rankings.

## Product Requirements

1. Clicking a product image opens the exact associated product in a new tab.
2. Clicking a work title or work cover continues to open the exact Douyin work.
3. Consecutive clicks on different product rows never reuse the previous product ID.
4. The extension opens nothing when the product identity is missing or ambiguous.
5. Existing graphic and video jump behavior must not regress.
6. Opening the public product URL must not require an additional host permission.

## Non-Goals

- Do not make metric cells, ranking numbers, author avatars, or arbitrary product-looking images clickable.
- Do not infer a product ID from the last click, the clipboard, a document-wide scan, or a stale ranking response.
- Do not bypass authentication, quotas, visibility rules, or platform permissions.
- Do not change the destination query beyond the stable `id` and `origin_type=buyin_profile_other` parameters.

## Correctness Invariants

1. A click is a product click only when its target is an image inside the current table row's semantic `关联商品` cell.
2. A product ID is accepted only from the product subtree of the same ranking response row. Generic content IDs must never become product IDs.
3. Product matching uses only records from the active request context and generation.
4. The clicked product image must match the selected product record, unless the cell already contains a validated direct product URL.
5. Multiple records that resolve to the same product URL are equivalent; multiple different product URLs are ambiguous and must be rejected.
6. A product click must not trigger the work-copy fallback or open a Douyin URL.

## Current-State Evidence

- The product image is rendered in its own third table cell under `关联商品`.
- The current DOM contains only an image under a `product-*` wrapper; it does not expose a product anchor or product ID.
- The current generic image classifier treats images as content candidates, so product clicks can enter the work-jump path.
- Ranking responses are already captured and scoped by request context and generation, making them the authoritative source for product identity.

## Architecture

### Data Model

Extend each content record with an optional associated product:

```js
{
  kind: "graphic" | "video",
  id: "...",
  title: "...",
  targetUrl: "https://www.douyin.com/...",
  imageKeys: ["..."],
  products: [{
    id: "3815426820988338493",
    targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other",
    imageKeys: ["https://...product-cover..."]
  }]
}
```

Product IDs are read only from explicitly product-scoped objects or keys such as `product_info.product_id`, `product_id`, `goods_id`, or `commodity_id`. An `item_id` is accepted as a product ID only when it is inside a verified product-scoped subtree. IDs must contain 12 to 24 digits.

### Response Extraction

The current recursive content extractor can see sibling product data but does not preserve the association. Add row-aware extraction:

1. Detect a ranking row object containing a content subtree and a product subtree.
2. Build the existing content record from the content subtree or row.
3. Build associated product candidates from only the product subtree.
4. Attach the candidates as `products[]` to that content record before deduplication.
5. Preserve the current request context and generation replacement rules.

If a row contains multiple distinct products and the response does not identify which rendered image was clicked, retain all product candidates and require a unique image match at click time.

### Click Classification

Resolve click intent before running the existing work-jump flow:

```text
left click
  -> ignored control/link? stop
  -> image inside semantic 关联商品 cell? product flow
  -> existing work title/cover intent? work flow
  -> stop
```

The primary DOM boundary is the clicked image's closest table cell and that cell's corresponding column header text. A product-class wrapper may be used only as a compatibility signal when it is still contained by a table row and the clicked element is an image.

### Product Matching

The product flow receives the clicked image URL and a snapshot of the current row:

1. Accept a direct cell URL only if it normalizes to the approved Haohuo product-detail path and contains a valid product ID.
2. Find the exact content record for the current row using the existing active-context matcher.
3. Select one product from that record's `products[]` whose image keys match the clicked image.
4. If the content record cannot be identified, allow a fallback only when the clicked product image resolves to one unique product target across active records.
5. Reject missing, stale, or ambiguous results.

### Opening the Target

Build product URLs internally from the validated product ID. Do not trust arbitrary response hosts, paths, or query strings.

```js
window.open(product.targetUrl, "_blank", "noopener,noreferrer");
```

Diagnostics record `lastProductMatch` and `lastOpenUrl` so failed browser acceptance is observable.

## Error Handling

- Missing product ID: do nothing and record `product_id_missing`.
- Product image mismatch: do nothing and record `product_image_mismatch`.
- Multiple different product targets: do nothing and record `product_match_ambiguous`.
- Popup blocked: retain the attempted target in diagnostics; do not navigate the ranking tab.
- Response schema not recognized: preserve existing work navigation and collect a bounded diagnostic schema summary.

## Testing

### Core Tests

- Extract the exact product ID and image from a real-shaped ranking row.
- Build the canonical Haohuo URL for `3815426820988338493`.
- Never use content `item_id` as a product ID.
- Match duplicate rows that share one product target.
- Reject one image mapped to different product IDs.
- Reject product IDs outside the 12-to-24-digit constraint.

### Click Integration Tests

- Clicking the `关联商品` image opens one Haohuo tab and no Douyin tab.
- Two consecutive product clicks open two different IDs.
- A product click never triggers the copy-ID control.
- A work title and work cover still follow the existing Douyin flow.
- Metric cells, author avatars, pagination, and non-product images remain unchanged.
- Page/filter generation changes discard old product candidates.

### Real Chrome Acceptance

1. Reload the unpacked extension and refresh the Compass ranking page.
2. Click the first graphic-ranking product image shown in the supplied screenshot.
3. Verify the new tab URL is exactly the Haohuo detail URL for `3815426820988338493`.
4. Return to the ranking page and click a different row's product image; verify a different product ID opens.
5. Click a graphic title and a video title; verify existing exact-work navigation still succeeds.

## Release Gates

- Focused tests must fail before implementation and pass afterward.
- Full core, XHR, loader, syntax, packaging, and artifact-audit checks must pass.
- Real Chrome acceptance must pass before versioning and tagging.
- Release as patch version `0.0.13` with an annotated `v0.0.13` tag and audited ZIP.
