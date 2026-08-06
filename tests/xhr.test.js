const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const coreSource = fs.readFileSync(path.join(root, "core.js"), "utf8");
const xhrSource = fs.readFileSync(path.join(root, "xhr.js"), "utf8");

function deferred() {
  let resolve;
  const promise = new Promise(done => {
    resolve = done;
  });
  return { promise, resolve };
}

function response(payload, options = {}) {
  return {
    status: 200,
    headers: {
      get(name) {
        if (name === "content-type") return options.contentType || "application/json";
        if (name === "content-length") return options.contentLength || "";
        return "";
      }
    },
    clone() {
      options.onClone && options.onClone();
      return {
        text() {
          return Promise.resolve(JSON.stringify(payload));
        }
      };
    }
  };
}

function makeElement(text, options = {}) {
  return {
    tagName: options.tagName || "DIV",
    innerText: text,
    textContent: text,
    currentSrc: options.currentSrc || "",
    src: options.src || "",
    attributes: [],
    parentElement: options.parentElement || null,
    click: options.click || (() => {}),
    contains(node) {
      return node === this;
    },
    getAttribute() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    closest(selector) {
      if (selector.includes("tr") && options.row) return options.row;
      if (selector.includes("img,video,picture") && options.isContent) return this;
      return null;
    }
  };
}

function makeProductTableRow(options = {}) {
  const title = options.title || "榜单作品";
  const workImageUrl = options.workImageUrl || "https://p6-compass-sign.byteimg.com/work.webp";
  const productImageUrl = options.productImageUrl || "https://p3-aio.ecombdimg.com/product.webp";
  const copyElement = options.copyElement || null;
  const headers = [makeElement("排名"), makeElement("图文信息"), makeElement("关联商品")];
  const table = {
    querySelectorAll(selector) {
      return selector === "thead th" ? headers : [];
    }
  };
  const row = makeElement("图文榜单 " + title + " 关联商品", {});
  const productCell = makeElement("", {});
  productCell.cellIndex = 2;
  productCell.closest = selector => {
    if (selector.includes("tr")) return row;
    if (selector.includes("table")) return table;
    return null;
  };
  const productWrapper = makeElement("", {});
  const productImage = makeElement("", {
    tagName: "IMG",
    currentSrc: productImageUrl,
    src: productImageUrl,
    isContent: true
  });
  productWrapper.querySelectorAll = selector => selector === "img" ? [productImage] : [];
  productWrapper.closest = selector => {
    if (selector.includes("td") || selector.includes("[role='cell']")) return productCell;
    if (selector.includes("[class*='product']")) return productWrapper;
    if (selector.includes("tr")) return row;
    return null;
  };
  productImage.closest = selector => {
    if (selector.includes("td") || selector.includes("[role='cell']")) return productCell;
    if (selector.includes("[class*='product']")) return productWrapper;
    if (selector.includes("tr")) return row;
    if (selector.includes("img,video,picture")) return productImage;
    return null;
  };
  const workImage = makeElement("", {
    tagName: "IMG",
    currentSrc: workImageUrl,
    src: workImageUrl,
    isContent: true
  });
  workImage.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? workImage : null);
  const titleTarget = makeElement(title, { isContent: true });
  titleTarget.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? titleTarget : null);

  row.querySelectorAll = selector => {
    if (selector === "*") return copyElement ? [copyElement] : [];
    if (selector === "img") return [workImage, productImage];
    if (selector === "a[href]") return [];
    return [];
  };
  if (copyElement) copyElement.parentElement = row;

  return { row, productCell, productWrapper, productImage, titleTarget, workImage };
}

function productRankItem(options) {
  return {
    content_info: {
      item_type: options.kind || "photo",
      item_base_info: {
        item_id: options.workId,
        item_title: options.title,
        item_cover: options.workImageUrl
      }
    },
    product_info: {
      product_id: options.productId,
      product_image: options.productImageUrl
    }
  };
}

function makeRow(copyElement, image) {
  const row = makeElement("图文榜单 当前行", {});
  row.querySelectorAll = selector => {
    if (selector === "*") return copyElement ? [copyElement] : [];
    if (selector === "img") return image ? [image] : [];
    return [];
  };
  return row;
}

function createHarness() {
  const listeners = {};
  const requests = [];
  const pendingWindows = [];
  const clipboardWrites = [];
  let clipboard = "old clipboard";
  class ResponseMock {
    constructor(url, payload) {
      this.url = url;
      this.status = 200;
      this.headers = {
        get(name) {
          return name === "content-type" ? "application/json" : "";
        }
      };
      this.payload = payload;
    }

    json() {
      return Promise.resolve(this.payload);
    }

    text() {
      return Promise.resolve(JSON.stringify(this.payload));
    }
  }
  class XMLHttpRequestMock {
    addEventListener() {}
    open() {}
    send() {}
  }

  const document = {
    documentElement: {},
    body: { innerText: "排名 1 的旧 ID 7311111111111111111" },
    addEventListener(name, handler) {
      listeners[name] = handler;
    },
    querySelectorAll() {
      return [];
    }
  };
  const window = {
    location: { href: "https://compass.jinritemai.com/shop/chance/rank" },
    fetch(url) {
      const request = deferred();
      request.url = url;
      requests.push(request);
      return request.promise;
    },
    open(url) {
      const pending = { url: String(url || ""), closed: false, location: { href: "" }, close() { this.closed = true; } };
      pendingWindows.push(pending);
      return pending;
    },
    console: { log() {}, warn() {}, error() {} }
  };
  const context = {
    window,
    document,
    Response: ResponseMock,
    XMLHttpRequest: XMLHttpRequestMock,
    URL,
    URLSearchParams,
    navigator: {
      clipboard: {
        readText: () => Promise.resolve(clipboard),
        writeText(value) {
          clipboardWrites.push(String(value));
          return Promise.reject(new Error("NotAllowedError: Document is not focused"));
        }
      }
    },
    performance: { getEntriesByType: () => [] },
    FormData: class FormData {},
    setTimeout,
    clearTimeout,
    Date,
    Promise,
    console: window.console
  };
  context.globalThis = context;
  window.window = window;
  const fetchBeforeHook = window.fetch;
  vm.runInNewContext(coreSource, context, { filename: "core.js" });
  window.DoudianJumpCore = context.DoudianJumpCore;
  vm.runInNewContext(xhrSource, context, { filename: "xhr.js" });

  return {
    context,
    click(target) {
      const event = {
        target,
        button: 0,
        preventDefault() {},
        stopPropagation() {},
        stopImmediatePropagation() {}
      };
      listeners.click(event);
    },
    requests,
    fetchBeforeHook,
    pendingWindows,
    clipboardWrites,
    writeClipboard(value) {
      return context.navigator.clipboard.writeText(value).catch(() => {});
    },
    setClipboard(value) {
      clipboard = value;
    }
  };
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve, 0));
}

const tests = [];

tests.push((async () => {
  const harness = createHarness();
  const oldRequest = harness.context.window.fetch("/compass_api/content/rank/image_text_direct_trade?page=1");
  const newRequest = harness.context.window.fetch("/compass_api/content/rank/image_text_direct_trade?page=2");
  assert.equal(harness.requests.length, 2);

  harness.requests[1].resolve(response({ data: { list: [{ item_id: "7322222222222222222", title: "当前页", item_type: "image_text" }] } }));
  await newRequest;
  await flush();
  harness.requests[0].resolve(response({ data: { list: [{ item_id: "7311111111111111111", title: "旧页", item_type: "image_text" }] } }));
  await oldRequest;
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.activeGeneration, 2);
  assert.deepEqual(Array.from(state.records, record => record.id), ["7322222222222222222"]);
})());

tests.push((async () => {
  const harness = createHarness();
  const target = makeElement("当前行标题", { isContent: true });
  const row = makeRow(null, target);
  target.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? target : null);

  harness.click(target);
  await flush();
  assert.equal(harness.pendingWindows.length, 0, "must not scan another row or document body for an ID");
})());

tests.push((async () => {
  const harness = createHarness();
  const target = makeElement("图文标题", { isContent: true });
  const copy = makeElement("点击复制图文 ID");
  const row = makeRow(copy, target);
  copy.parentElement = row;
  target.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? target : null);

  harness.click(target);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "must not create an about:blank tab before a verified graphic ID exists");
})());

tests.push((async () => {
  const harness = createHarness();
  const target = makeElement("图文标题", { isContent: true });
  const copy = makeElement("点击复制图文 ID", {
    click() {
      harness.writeClipboard("7665985628362263739");
    }
  });
  const row = makeRow(copy, target);
  copy.parentElement = row;
  target.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? target : null);

  harness.click(target);
  await flush();

  assert.deepEqual(harness.clipboardWrites, ["7665985628362263739"]);
  assert.equal(harness.pendingWindows.length, 1, "the current row writeText ID must open exactly one note");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/note/7665985628362263739");
})());

tests.push((async () => {
  const harness = createHarness();
  const firstTarget = makeElement("图文标题一", { isContent: true });
  const secondTarget = makeElement("图文标题二", { isContent: true });
  const firstCopy = makeElement("点击复制图文 ID", {
    click() {
      setTimeout(() => harness.writeClipboard("7311111111111111111"), 30);
    }
  });
  const secondCopy = makeElement("点击复制图文 ID", {
    click() {
      harness.writeClipboard("7322222222222222222");
    }
  });
  const firstRow = makeRow(firstCopy, firstTarget);
  const secondRow = makeRow(secondCopy, secondTarget);
  firstCopy.parentElement = firstRow;
  secondCopy.parentElement = secondRow;
  firstTarget.closest = selector => selector.includes("tr") ? firstRow : (selector.includes("img,video,picture") ? firstTarget : null);
  secondTarget.closest = selector => selector.includes("tr") ? secondRow : (selector.includes("img,video,picture") ? secondTarget : null);

  harness.click(firstTarget);
  harness.click(secondTarget);
  await new Promise(resolve => setTimeout(resolve, 70));

  assert.deepEqual(harness.clipboardWrites, ["7322222222222222222", "7311111111111111111"]);
  assert.equal(harness.pendingWindows.length, 1, "a delayed write from the cancelled click must be ignored");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/note/7322222222222222222");
})());

tests.push((async () => {
  const harness = createHarness();
  const target = makeElement("图文标题", { isContent: true });
  const copy = makeElement("点击复制图文 ID", {
    click() {
      harness.writeClipboard("作者名称 12345678901");
    }
  });
  const row = makeRow(copy, target);
  copy.parentElement = row;
  target.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? target : null);

  harness.click(target);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "non-work clipboard writes must never open a page");
})());

tests.push((async () => {
  const harness = createHarness();
  let firstCopyClicks = 0;
  let secondCopyClicks = 0;
  const firstTarget = makeElement("图文标题一", { isContent: true });
  const secondTarget = makeElement("图文标题二", { isContent: true });
  const firstCopy = makeElement("点击复制图文 ID", { click() { firstCopyClicks += 1; } });
  const secondCopy = makeElement("点击复制图文 ID", { click() { secondCopyClicks += 1; harness.setClipboard("7322222222222222222"); } });
  const firstRow = makeRow(firstCopy, firstTarget);
  const secondRow = makeRow(secondCopy, secondTarget);
  firstCopy.parentElement = firstRow;
  secondCopy.parentElement = secondRow;
  firstTarget.closest = selector => selector.includes("tr") ? firstRow : (selector.includes("img,video,picture") ? firstTarget : null);
  secondTarget.closest = selector => selector.includes("tr") ? secondRow : (selector.includes("img,video,picture") ? secondTarget : null);

  harness.click(firstTarget);
  harness.click(secondTarget);
  await flush();
  await new Promise(resolve => setTimeout(resolve, 60));

  assert.equal(firstCopyClicks, 1, "the first copy runs inside its user gesture");
  assert.equal(secondCopyClicks, 1);
  assert.equal(harness.pendingWindows.length, 1, "only the verified second click may open a tab");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/note/7322222222222222222");
  assert.equal(harness.context.window.__doudianJumpAssistant.getState().lastOpenUrl, "https://www.douyin.com/note/7322222222222222222");
})());

tests.push((async () => {
  const harness = createHarness();
  let cloneCount = 0;
  const request = harness.context.window.fetch("/compass_api/content/rank/image_text_direct_trade?page=1");
  harness.requests[0].resolve(response({ data: { list: [] } }, {
    contentLength: "1500001",
    onClone() { cloneCount += 1; }
  }));
  await request;
  await flush();

  assert.equal(cloneCount, 0, "oversized JSON must not be cloned");
  assert.equal(harness.context.window.__doudianJumpAssistant.getState().parsedRecordCount, 0);
})());

tests.push((async () => {
  const harness = createHarness();
  const request = harness.fetchBeforeHook("/compass_api/shop/content/image_text_direct_trade/board_list");
  harness.requests[0].resolve(new harness.context.Response(
    "https://compass.jinritemai.com/compass_api/shop/content/image_text_direct_trade/board_list",
    { data: { list: [{ item_id: "7344444444444444444", title: "图文作品", item_type: "image_text" }] } }
  ));
  const response = await request;
  await response.json();
  await flush();

  assert.equal(
    harness.context.window.__doudianJumpAssistant.getState().records[0].targetUrl,
    "https://www.douyin.com/note/7344444444444444444",
    "a cached pre-hook fetch reference must still be captured through Response.json"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  harness.context.window.fetch = harness.fetchBeforeHook;
  harness.context.XMLHttpRequest.prototype.open = function () {};
  harness.context.XMLHttpRequest.prototype.send = function () {};

  assert.equal(harness.context.window.fetch.__doudianJumpHook, "fetch");
  assert.equal(harness.context.XMLHttpRequest.prototype.open.__doudianJumpHook, "xhr-open");
  assert.equal(harness.context.XMLHttpRequest.prototype.send.__doudianJumpHook, "xhr-send");

  const request = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list");
  harness.requests[0].resolve(response({
    data: { list: [{ item_id: "7355555555555555555", title: "覆盖后图文", item_type: "image_text" }] }
  }));
  await request;
  await flush();

  assert.equal(
    harness.context.window.__doudianJumpAssistant.getState().records[0].targetUrl,
    "https://www.douyin.com/note/7355555555555555555",
    "a site overwrite must be rewrapped before the next graphic ranking request"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  let cloneCount = 0;
  const request = harness.context.window.fetch("/compass_api/user/profile");
  harness.requests[0].resolve(response({ data: { list: [] } }, { onClone() { cloneCount += 1; } }));
  await request;
  await flush();

  assert.equal(cloneCount, 0, "non-ranking API responses must not be cloned");
})());

tests.push((async () => {
  const harness = createHarness();
  let insideUserClick = false;
  let copiedDuringUserClick = false;
  const target = makeElement("图文标题", { isContent: true });
  const copy = makeElement("点击复制图文 ID", {
    click() {
      copiedDuringUserClick = insideUserClick;
      harness.setClipboard("7333333333333333333");
    }
  });
  const row = makeRow(copy, target);
  copy.parentElement = row;
  target.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? target : null);

  insideUserClick = true;
  harness.click(target);
  insideUserClick = false;
  await flush();

  assert.equal(copiedDuringUserClick, true, "copy must run synchronously while the user gesture is active");
})());

tests.push((async () => {
  const harness = createHarness();
  let copyClicks = 0;
  const copy = makeElement("点击复制图文 ID", { click() { copyClicks += 1; } });
  const item = productRankItem({
    workId: "7665985628362263739",
    title: "即食板栗仁",
    workImageUrl: "https://p6-compass-sign.byteimg.com/work.webp",
    productId: "3815426820988338493",
    productImageUrl: "https://p3-aio.ecombdimg.com/chestnut.webp"
  });
  const row = makeProductTableRow({
    title: item.content_info.item_base_info.item_title,
    workImageUrl: item.content_info.item_base_info.item_cover,
    productImageUrl: item.product_info.product_image,
    copyElement: copy
  });
  const request = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list?page=1");
  harness.requests[0].resolve(response({ data: { rank_list: [item] } }));
  await request;
  await flush();

  harness.click(row.productImage);
  await flush();

  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(
    harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other"
  );
  assert.equal(copyClicks, 0, "a product click must not invoke the work ID control");
})());

tests.push((async () => {
  const harness = createHarness();
  const first = productRankItem({
    workId: "7665985628362263739",
    title: "即食板栗仁",
    workImageUrl: "https://p6-compass-sign.byteimg.com/work-one.webp",
    productId: "3815426820988338493",
    productImageUrl: "https://p3-aio.ecombdimg.com/chestnut.webp"
  });
  const second = productRankItem({
    workId: "7660174329845525422",
    title: "约会糖果",
    workImageUrl: "https://p6-compass-sign.byteimg.com/work-two.webp",
    productId: "3815426820988338494",
    productImageUrl: "https://p3-aio.ecombdimg.com/candy.webp"
  });
  const firstRow = makeProductTableRow({
    title: first.content_info.item_base_info.item_title,
    workImageUrl: first.content_info.item_base_info.item_cover,
    productImageUrl: first.product_info.product_image
  });
  const secondRow = makeProductTableRow({
    title: second.content_info.item_base_info.item_title,
    workImageUrl: second.content_info.item_base_info.item_cover,
    productImageUrl: second.product_info.product_image
  });
  const request = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list?page=1");
  harness.requests[0].resolve(response({ data: { rank_list: [first, second] } }));
  await request;
  await flush();

  harness.click(firstRow.productImage);
  harness.click(secondRow.productImage);
  await flush();

  assert.deepEqual(
    harness.pendingWindows.map(item => item.url),
    [
      "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other",
      "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338494&origin_type=buyin_profile_other"
    ]
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const sharedImage = "https://p3-aio.ecombdimg.com/shared.webp";
  const first = productRankItem({
    workId: "7665985628362263739",
    title: "作品一",
    workImageUrl: "https://p6-compass-sign.byteimg.com/work-one.webp",
    productId: "3815426820988338493",
    productImageUrl: sharedImage
  });
  const second = productRankItem({
    workId: "7660174329845525422",
    title: "作品二",
    workImageUrl: "https://p6-compass-sign.byteimg.com/work-two.webp",
    productId: "3815426820988338494",
    productImageUrl: sharedImage
  });
  const unknownRow = makeProductTableRow({
    title: "无内容匹配",
    workImageUrl: "https://p6-compass-sign.byteimg.com/unknown.webp",
    productImageUrl: sharedImage
  });
  const request = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list?page=1");
  harness.requests[0].resolve(response({ data: { rank_list: [first, second] } }));
  await request;
  await flush();

  harness.click(unknownRow.productImage);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "an ambiguous product image must not open a tab");
})());

tests.push((async () => {
  const harness = createHarness();
  const oldItem = productRankItem({
    workId: "7665985628362263739",
    title: "旧页商品",
    workImageUrl: "https://p6-compass-sign.byteimg.com/old-work.webp",
    productId: "3815426820988338493",
    productImageUrl: "https://p3-aio.ecombdimg.com/shared-page.webp"
  });
  const currentItem = productRankItem({
    workId: "7660174329845525422",
    title: "当前页商品",
    workImageUrl: "https://p6-compass-sign.byteimg.com/current-work.webp",
    productId: "3815426820988338494",
    productImageUrl: "https://p3-aio.ecombdimg.com/shared-page.webp"
  });
  const oldRequest = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list?page=1");
  const currentRequest = harness.context.window.fetch("/compass_api/shop/content/image_text_direct_trade/board_list?page=2");
  harness.requests[1].resolve(response({ data: { rank_list: [currentItem] } }));
  await currentRequest;
  await flush();
  harness.requests[0].resolve(response({ data: { rank_list: [oldItem] } }));
  await oldRequest;
  await flush();

  const currentRow = makeProductTableRow({
    title: currentItem.content_info.item_base_info.item_title,
    workImageUrl: currentItem.content_info.item_base_info.item_cover,
    productImageUrl: currentItem.product_info.product_image
  });
  harness.click(currentRow.productImage);
  await flush();

  assert.equal(
    harness.pendingWindows[0] && harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338494&origin_type=buyin_profile_other"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "即食板栗仁",
    workImageUrl: "https://p6-compass-sign.byteimg.com/live-work.webp",
    productImageUrl: "https://p3-aio.ecombdimg.com/live-chestnut.webp"
  });
  const request = harness.context.window.fetch("/compass_api/shop/video/artc_video/rank");
  harness.requests[0].resolve(response({
    data: {
      GetArtcVideoRank: [{
        arct_video: {
          item_title: "即食板栗仁",
          item_cover: "https://p6-compass-sign.byteimg.com/live-work.webp"
        },
        bind_product_ids: ["3815426820988338493"],
        bind_products: [{
          product_id: "3815426820988338493",
          product_image: "https://p3-aio.ecombdimg.com/live-chestnut.webp"
        }]
      }]
    }
  }));
  await request;
  await flush();

  harness.click(row.productImage);
  await flush();

  assert.equal(
    harness.pendingWindows[0] && harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "即食板栗仁",
    workImageUrl: "https://p6-compass-sign.byteimg.com/live-work.webp",
    productImageUrl: "https://p3-aio.ecombdimg.com/live-chestnut.webp"
  });
  row.productWrapper.__reactProps$test = {
    productList: [{
      product_id: "3815426820988338493",
      product_image: row.productImage.currentSrc,
      product_name: "即食甜糯板栗仁"
    }]
  };

  harness.click(row.productImage);
  await flush();

  assert.deepEqual(
    harness.pendingWindows.map(item => item.url),
    ["https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other"],
    "the clicked product component may supply its exact bound product ID"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "即食板栗仁",
    productImageUrl: "https://p3-aio.ecombdimg.com/live-chestnut.webp"
  });
  row.productWrapper.__reactProps$test = {
    productList: [{
      product_id: "3815426820988338494",
      product_image: "https://p3-aio.ecombdimg.com/another-product.webp"
    }]
  };

  harness.click(row.productImage);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "bound data for another image must be ignored");
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "重复绑定商品",
    productImageUrl: "https://p3-aio.ecombdimg.com/shared-bound-product.webp"
  });
  row.productWrapper.__reactProps$test = {
    productList: [
      {
        product_id: "3815426820988338493",
        product_image: row.productImage.currentSrc
      },
      {
        product_id: "3815426820988338494",
        product_image: row.productImage.currentSrc
      }
    ],
    item_id: "7665985628362263739"
  };

  harness.click(row.productImage);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "ambiguous bound product IDs must be rejected");
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "React 父组件商品",
    productImageUrl: "https://p3-aio.ecombdimg.com/fiber-product.webp"
  });
  row.productWrapper.__reactFiber$test = {
    memoizedProps: { className: "product-wrapper" },
    return: {
      memoizedProps: {
        productList: [{
          product_id: "3815426820988338495",
          product_image: row.productImage.currentSrc
        }]
      },
      return: null
    }
  };

  harness.click(row.productImage);
  await flush();

  assert.equal(
    harness.pendingWindows[0] && harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338495&origin_type=buyin_profile_other",
    "the product data on a bounded React Fiber parent must be available"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "React 旧内部节点商品",
    productImageUrl: "https://p3-aio.ecombdimg.com/legacy-fiber-product.webp"
  });
  row.productWrapper.__reactInternalInstance$test = {
    memoizedProps: { className: "product-wrapper" },
    return: {
      memoizedProps: {
        productList: [{
          product_id: "3815426820988338496",
          product_image: row.productImage.currentSrc
        }]
      }
    }
  };

  harness.click(row.productImage);
  await flush();

  assert.equal(
    harness.pendingWindows[0] && harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338496&origin_type=buyin_profile_other"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeProductTableRow({
    title: "图片遮罩点击商品",
    productImageUrl: "https://p3-aio.ecombdimg.com/masked-product.webp"
  });
  row.productWrapper.__reactProps$test = {
    productList: [{
      product_id: "3815426820988338497",
      product_image: row.productImage.currentSrc
    }]
  };

  harness.click(row.productWrapper);
  await flush();

  assert.equal(
    harness.pendingWindows[0] && harness.pendingWindows[0].url,
    "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338497&origin_type=buyin_profile_other",
    "the image mask inside the associated-product cell must resolve its unique image"
  );
})());

tests.push((async () => {
  const harness = createHarness();
  const headers = [makeElement("排名"), makeElement("图文信息"), makeElement("关联商品")];
  const table = {
    querySelectorAll(selector) {
      return selector === "thead th" ? headers : [];
    }
  };
  const row = makeElement("作者头像", {});
  const cell = makeElement("", {});
  cell.cellIndex = 1;
  cell.closest = selector => {
    if (selector.includes("tr")) return row;
    if (selector.includes("table")) return table;
    return null;
  };
  const avatar = makeElement("", {
    tagName: "IMG",
    currentSrc: "https://p26.douyinpic.com/avatar.webp",
    src: "https://p26.douyinpic.com/avatar.webp"
  });
  const misleadingWrapper = makeElement("", {});
  misleadingWrapper.querySelectorAll = selector => selector === "img" ? [avatar] : [];
  misleadingWrapper.closest = selector => {
    if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
    if (selector.includes("[class*='product']")) return misleadingWrapper;
    if (selector.includes("tr")) return row;
    return null;
  };
  misleadingWrapper.__reactProps$test = {
    product_id: "3815426820988338498",
    product_image: avatar.currentSrc
  };
  row.querySelectorAll = selector => selector === "img" ? [avatar] : [];

  harness.click(misleadingWrapper);
  await flush();

  assert.equal(harness.pendingWindows.length, 0, "a product-like wrapper in the work-info column must be ignored");
})());

Promise.all(tests).then(() => {
  console.log("xhr tests passed");
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
