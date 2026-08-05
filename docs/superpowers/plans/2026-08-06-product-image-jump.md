# Product Image Jump Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open the exact Haohuo product detail page when a user clicks an image in a Compass content ranking table's `关联商品` column.

**Architecture:** Extend each request-scoped content record with product candidates extracted only from product-scoped response subtrees. Resolve product clicks before the existing work-click flow, require the clicked product image and current row to identify one unique product target, and fail closed when identity is missing or ambiguous.

**Tech Stack:** Chrome/Edge Manifest V3, plain JavaScript, Node.js `assert`/`vm` tests, shell release audit, real Chrome acceptance through browser control.

## Global Constraints

- Source scope is only `/Users/sunchanghao/浏览器插件/创新跳转插件(7) 2`.
- Do not read or modify `/Users/sunchanghao/Documents/抖音系统`.
- Apply to every Compass content ranking table with a semantic `关联商品` column.
- Product clicks must never enter the Douyin work or copy-ID flow.
- Product IDs come only from product-scoped response data and contain 12 to 24 digits.
- Missing or ambiguous identity opens nothing.
- Preserve existing exact graphic and video work navigation.
- Add no Haohuo host permission; `window.open` does not require one.
- Release only after automated tests and real Chrome acceptance pass.

---

### Task 1: Extract and Match Request-Scoped Product Candidates

**Files:**
- Modify: `core.js`
- Test: `tests/core.test.js`

**Interfaces:**
- Produces: `record.products: Array<{ id, targetUrl, imageKeys }>`.
- Produces: `explainProductMatchForSnapshot(clickedImageUrl, rowSnapshot, records)` returning `{ reason, product }`.
- Consumes: existing `normalizeImageUrl`, `explainMatchForSnapshot`, and request-scoped record arrays.

- [ ] **Step 1: Add failing extraction and URL tests**

Add a real-shaped ranking row fixture with separate content and product subtrees:

```js
const productGraphicPayload = {
  data: {
    rank_list: [{
      content_info: {
        item_type: "photo",
        item_base_info: {
          item_id: "7665985628362263739",
          item_title: "即食板栗仁",
          item_cover: "https://p6-compass-sign.byteimg.com/work.webp"
        }
      },
      product_info: {
        product_id: "3815426820988338493",
        product_image: "https://p3-aio.ecombdimg.com/chestnut.webp"
      }
    }]
  }
};

const [record] = core.extractRecordsFromResponse(
  "/compass_api/shop/content/image_text_direct_trade/board_list",
  productGraphicPayload
);

assert.deepEqual(record.products, [{
  id: "3815426820988338493",
  targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other",
  imageKeys: ["https://p3-aio.ecombdimg.com/chestnut.webp"]
}]);
```

Add rejection assertions proving the content `item_id` is never used as a product ID and 11-digit/25-digit product IDs produce `products: []`.

- [ ] **Step 2: Run the core test and verify RED**

Run: `node tests/core.test.js`

Expected: FAIL because records do not expose `products` or canonical Haohuo targets.

- [ ] **Step 3: Implement product-scoped extraction**

Add canonical construction and bounded product-subtree collection:

```js
const PRODUCT_ID_KEYS = ["productid", "goodsid", "commodityid", "itemid"];

function productDetailUrlFromId(id) {
  return /^\d{12,24}$/.test(String(id || ""))
    ? "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id="
      + String(id)
      + "&origin_type=buyin_profile_other"
    : "";
}

function collectProductSubtrees(value, output, depth) {
  if (!isObject(value) || depth > 7) return;
  if (Array.isArray(value)) {
    value.forEach(child => collectProductSubtrees(child, output, depth + 1));
    return;
  }
  Object.keys(value).forEach(key => {
    const child = value[key];
    if (!isObject(child)) return;
    if (/(product|goods|commodity)/i.test(normaliseKey(key))) output.push(child);
    collectProductSubtrees(child, output, depth + 1);
  });
}
```

For each verified subtree, select the first valid explicit product ID, collect image keys only from that subtree, require at least one image, build the canonical target, dedupe by target URL, and attach `products` in `makeRecord`. Increase `recordCompletenessScore` when product candidates exist so the row-level record wins over a duplicate nested content record.

- [ ] **Step 4: Add failing unique-match and ambiguity tests**

Test the public interface:

```js
const match = core.explainProductMatchForSnapshot(
  "https://p3-aio.ecombdimg.com/chestnut.webp?x=1",
  {
    hrefs: [],
    imageUrls: ["https://p6-compass-sign.byteimg.com/work.webp"],
    ids: [],
    text: "即食板栗仁"
  },
  [record]
);
assert.equal(match.product.id, "3815426820988338493");
```

Also assert:

- two records with the same clicked product image and same target resolve successfully;
- one clicked image mapped to two different product IDs returns `{ reason: "product_match_ambiguous", product: null }`;
- a row content match whose product image differs returns `{ reason: "product_image_mismatch", product: null }`.

- [ ] **Step 5: Run the core test and verify RED**

Run: `node tests/core.test.js`

Expected: FAIL because `explainProductMatchForSnapshot` does not exist.

- [ ] **Step 6: Implement deterministic product matching**

Normalize the clicked image, first identify the current content record with `explainMatchForSnapshot`, then require a matching product image in that record. If content matching fails, flatten products from active records and accept only one unique target for the clicked image. Return explicit failure reasons for missing image, mismatch, and ambiguity.

- [ ] **Step 7: Run focused tests and verify GREEN**

Run: `node tests/core.test.js`

Expected: `core tests passed`.

- [ ] **Step 8: Commit the data-layer deliverable**

```bash
git add core.js tests/core.test.js
git commit -m "feat: extract associated product targets"
```

### Task 2: Route Product-Cell Clicks Before Work Navigation

**Files:**
- Modify: `xhr.js`
- Test: `tests/xhr.test.js`

**Interfaces:**
- Consumes: `core.explainProductMatchForSnapshot(clickedImageUrl, rowSnapshot, activeRecords())`.
- Produces: `findProductImageClick(target)` returning `{ cell, image, directHref } | null`.
- Produces: diagnostics field `lastProductMatch`.

- [ ] **Step 1: Extend the XHR test harness with semantic table cells**

Add helpers that model a row with a `关联商品` header, a product cell, a product image, a work title, and a copy control. The product image must return its current source and closest cell/row; the cell must expose `cellIndex`, its table, and a product-class wrapper fallback.

- [ ] **Step 2: Add the failing exact-product click test**

Feed the captured ranking payload through the hooked fetch, click the product image, and assert:

```js
assert.equal(harness.pendingWindows.length, 1);
assert.equal(
  harness.pendingWindows[0].url,
  "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other"
);
assert.equal(copyClicks, 0, "a product click must not invoke the work ID control");
```

- [ ] **Step 3: Add failing click-isolation tests**

Add tests for:

- two consecutive product images opening two different product IDs;
- an ambiguous image opening no tab;
- a normal work title still opening its Douyin target;
- a metric cell and author avatar remaining unchanged;
- an old page response resolving after a new page response not affecting product selection.

- [ ] **Step 4: Run the XHR test and verify RED**

Run: `node tests/xhr.test.js`

Expected: FAIL because a product image currently enters the generic content/copy flow.

- [ ] **Step 5: Implement semantic product-cell detection**

Add a bounded detector:

```js
function findProductImageClick(target) {
  if (!target || !target.closest || String(target.tagName || "").toLowerCase() !== "img") return null;
  const cell = target.closest("td,[role='cell']");
  const row = cell && rowContainerFromElement(cell);
  if (!cell || !row) return null;

  const table = cell.closest && cell.closest("table");
  const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
  const headerText = headers[cell.cellIndex] && elementSignalText(headers[cell.cellIndex]);
  const productWrapper = target.closest("[class*='product'],[class*='goods'],[class*='commodity']");
  if (!/关联商品/.test(String(headerText || "")) && !productWrapper) return null;

  const link = target.closest("a[href]");
  return { cell, row, image: target, directHref: link && link.href || "" };
}
```

Do not classify wrapper matches outside a semantic row. Do not accept non-image descendants.

- [ ] **Step 6: Implement product flow before `shouldHandleClick`**

For a plain left click:

1. Call `findProductImageClick(event.target)`.
2. Build the current row snapshot with `core.createSnapshotFromElement`.
3. Resolve the product through `core.explainProductMatchForSnapshot`.
4. Record `{ reason, product }` in `diagnostics.lastProductMatch`.
5. Always stop the recognized product click from falling through to the work flow.
6. Open only when `product.targetUrl` exists.

Add product summaries to `summariseRecord` and `getState()` without retaining raw payloads.

- [ ] **Step 7: Run focused tests and verify GREEN**

Run: `node tests/xhr.test.js`

Expected: `xhr tests passed`.

- [ ] **Step 8: Run existing work-navigation regressions**

Run: `node tests/core.test.js && node tests/xhr.test.js && node tests/loader.test.js`

Expected: all three suites pass.

- [ ] **Step 9: Commit the click-layer deliverable**

```bash
git add xhr.js tests/xhr.test.js
git commit -m "feat: open associated products from ranking images"
```

### Task 3: Real-Response Verification, Chrome Acceptance, and Release

**Files:**
- Modify: `manifest.json`
- Modify: `INSTALL.md`
- Modify tests only if real-response evidence reveals a schema variant.

**Interfaces:**
- Produces: version `0.0.13`, annotated tag `v0.0.13`, audited distributable ZIP.
- Consumes: diagnostics `records[].products`, `lastProductMatch`, and `lastOpenUrl`.

- [ ] **Step 1: Reload the unpacked extension without versioning**

Open `chrome://extensions`, reload the existing unpacked extension, refresh the Compass ranking page, and confirm diagnostics captured product candidate `3815426820988338493` for the first graphic row.

If the live response uses a product-scoped key not represented by the fixture, first add a failing core test for that exact bounded schema variant, watch it fail, then implement only that variant and rerun all focused tests.

- [ ] **Step 2: Verify the supplied board-product acceptance case**

Click the first `关联商品` image and require the new tab URL to equal:

```text
https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other
```

Return to the ranking tab, click the second row's product image, and require a different product ID. Confirm the first product ID is not reused.

- [ ] **Step 3: Verify work-navigation regressions in Chrome**

Click one graphic title and one video title. Require each opened Douyin URL and page title to correspond to the clicked row. Confirm product clicks opened no Douyin tab and work clicks opened no Haohuo tab.

- [ ] **Step 4: Bump the patch version after acceptance**

Change `manifest.json` from `0.0.12` to `0.0.13`. Update both archive and extracted-folder names in `INSTALL.md`.

- [ ] **Step 5: Run the complete release gate**

Run:

```bash
node tests/core.test.js &&
node tests/xhr.test.js &&
node tests/loader.test.js &&
node --check core.js &&
node --check xhr.js &&
node --check loader.js &&
tests/artifact-audit.test.sh &&
tests/package-release.test.sh &&
git diff --check
```

Expected: all suites, syntax checks, artifact audit, package test, and whitespace check pass; `releases/创新跳转插件-v0.0.13.zip` exists.

- [ ] **Step 6: Commit and tag only the accepted release**

```bash
git add manifest.json INSTALL.md
git commit -m "release: innovation jump plugin v0.0.13"
git tag -a v0.0.13 -m "创新跳转插件 v0.0.13"
```

- [ ] **Step 7: Audit the existing ZIP against the tag**

Run:

```bash
scripts/artifact-audit.sh releases/创新跳转插件-v0.0.13.zip v0.0.13
shasum -a 256 releases/创新跳转插件-v0.0.13.zip
git status --short
```

Expected: tag audit passes, SHA-256 is recorded, and the worktree is clean.

