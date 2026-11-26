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

function talentVideo(index, prefix = "7") {
  const id = prefix + String(index + 1).padStart(18, "0");
  return {
    item_id: id,
    item_title: "达人视频 " + (index + 1),
    item_cover: "https://p6-compass-sign.byteimg.com/talent-" + prefix + "-" + (index + 1) + ".webp?x-expires=1"
  };
}

function talentAuthor(options = {}) {
  return {
    rank: options.rank || 1,
    author_id: options.authorId || "998877665544332211",
    author_name: options.authorName || "测试达人",
    video_list: options.videos || Array.from({ length: 20 }, (_, index) => talentVideo(index, options.prefix || "7"))
  };
}

function baiyingCellValue(value) {
  return { cell_type: 1, children: [], value: { unit: 1, value_str: value } };
}

function baiyingGraphicRow(options = {}) {
  const id = options.id || "7649281197138406011";
  const title = options.title === undefined ? "百应图文作品" : options.title;
  const cover = options.cover || "https://p6-compass-sign.byteimg.com/baiying-work.webp?x-expires=1";
  const authorName = options.authorName || "百应达人";
  const publishTime = options.publishTime || "2026/06/09 14:37:45";
  return {
    cell_info: {
      graphic: {
        graphic_id_value: baiyingCellValue(id),
        graphic_title_value: baiyingCellValue(title),
        graphic_cover_value: baiyingCellValue(cover),
        graphic_author_id_value: baiyingCellValue("60964180324"),
        graphic_author_name_value: baiyingCellValue(authorName),
        graphic_publish_ts_value: baiyingCellValue(publishTime)
      },
      product: {
        product_children: {
          children: [{ cell_info: { product_id: { product_id_value: baiyingCellValue("3820939314917933334") } } }]
        }
      }
    }
  };
}

function baiyingGraphicPayload(rows) {
  return {
    data: {
      rpc_data: {
        BaseResp: { StatusCode: 0, StatusMessage: "" },
        data: rows,
        page_result: { page_no: 1, page_size: 10, total: 100 },
        st: 0
      }
    },
    message: "success",
    st: 0
  };
}

function makeBaiyingGraphicTableRow(options = {}) {
  const title = options.title === undefined ? "百应图文作品" : options.title;
  const coverUrl = options.coverUrl || "https://p9-compass-sign.byteimg.com/baiying-work.webp?from=dom";
  const authorName = options.authorName || "百应达人";
  const publishTime = options.publishTime || "2026/06/09 14:37:45";
  const headers = [
    makeElement("排名"),
    makeElement("图文信息"),
    makeElement("相关商品"),
    makeElement("结算有效成交金额")
  ];
  const table = { querySelectorAll(selector) { return selector === "thead th" ? headers : []; } };
  const row = makeElement("1\n" + title + "\n" + authorName + "\n发布时间:" + publishTime);
  const infoCell = makeElement("");
  infoCell.cellIndex = 1;
  infoCell.closest = selector => {
    if (selector.includes("table")) return table;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  const coverWrapper = makeElement("");
  coverWrapper.className = "videoCover-Acs5YT";
  const coverImage = makeElement("", { tagName: "IMG", currentSrc: coverUrl, src: coverUrl, isContent: true });
  const titleTarget = makeElement(title, { isContent: true });
  titleTarget.className = "ecom-dorami-info-card-title-content";

  coverWrapper.querySelectorAll = selector => selector === "img" ? [coverImage] : [];
  coverWrapper.closest = selector => {
    if (selector.includes("videoCover") || selector.includes("graphicCover")) return coverWrapper;
    if (selector.includes("td") || selector.includes("[role='cell']")) return infoCell;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  coverImage.parentElement = coverWrapper;
  coverImage.closest = selector => {
    if (selector.includes("videoCover") || selector.includes("graphicCover")) return coverWrapper;
    if (selector.includes("img,video,picture")) return coverImage;
    if (selector.includes("td") || selector.includes("[role='cell']")) return infoCell;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  titleTarget.closest = selector => {
    if (selector.includes("info-card-title-content") || selector.includes("graphicTitle")) return titleTarget;
    if (selector.includes("td") || selector.includes("[role='cell']")) return infoCell;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  row.querySelectorAll = selector => {
    if (selector === "img") return [coverImage];
    if (selector === "a[href]" || selector === "*" || selector === "td") return selector === "td" ? [makeElement("1"), infoCell] : [];
    return [];
  };
  row.closest = selector => selector.includes("table") ? table : (selector.includes("tr") ? row : null);

  return { row, infoCell, coverWrapper, coverImage, titleTarget };
}

function makeTalentTableRow(options = {}) {
  const authorName = options.authorName || "测试达人";
  const rank = options.rank || 1;
  const coverUrls = options.coverUrls || Array.from(
    { length: 20 },
    (_, index) => "https://p6-compass-sign.byteimg.com/talent-7-" + (index + 1) + ".webp?from=dom"
  );
  const headers = Array.from({ length: 10 }, (_, index) => {
    if (index === 1) return makeElement("帐号");
    if (index === 8) return makeElement("TOP20短视频");
    return makeElement("列" + index);
  });
  const table = {
    querySelectorAll(selector) {
      return selector === "thead th" ? headers : [];
    }
  };
  const row = makeElement(rank + "\n" + authorName + "\n粉丝数：1000\n+17");
  const cell = makeElement("");
  cell.cellIndex = 8;
  cell.closest = selector => {
    if (selector.includes("table")) return table;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  const cells = Array.from({ length: 10 }, (_, index) => makeElement(index === 1 ? authorName + "\n粉丝数：1000" : ""));
  cells[8] = cell;
  cells.forEach((tableCell, index) => {
    tableCell.cellIndex = index;
    if (tableCell === cell) return;
    tableCell.closest = selector => {
      if (selector.includes("table")) return table;
      if (selector.includes("tr") || selector.includes("[role='row']")) return row;
      return null;
    };
  });

  function coverImage(url) {
    const image = makeElement("", { tagName: "IMG", currentSrc: url, src: url });
    image.closest = selector => {
      if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
      if (selector.includes("tr") || selector.includes("[role='row']")) return row;
      return null;
    };
    return image;
  }

  const direct = [0, 1].map(index => {
    const image = coverImage(coverUrls[index]);
    const wrapper = makeElement("");
    wrapper.className = "videoWrapper-fx9vcu coverImg-Gp9f5u";
    wrapper.parentElement = cell;
    wrapper.querySelectorAll = selector => selector === "img" ? [image] : [];
    wrapper.closest = selector => {
      if (selector.includes("videoWrapper")) return wrapper;
      if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
      if (selector.includes("tr") || selector.includes("[role='row']")) return row;
      return null;
    };
    image.parentElement = wrapper;
    image.closest = selector => {
      if (selector.includes("videoWrapper")) return wrapper;
      if (selector.includes("img,video,picture")) return image;
      if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
      if (selector.includes("tr") || selector.includes("[role='row']")) return row;
      return null;
    };
    return { wrapper, image };
  });
  const moreImage = coverImage(coverUrls[2]);
  const more = makeElement("+17");
  more.className = "moreVideo-ksvwMV";
  more.parentElement = cell;
  more.querySelectorAll = selector => selector === "img" ? [moreImage] : [];
  more.closest = selector => {
    if (selector.includes("moreVideo")) return more;
    if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  cell.querySelectorAll = selector => selector.includes("videoWrapper") ? direct.map(item => item.wrapper) : [];
  row.querySelectorAll = selector => {
    if (selector.includes("td") || selector.includes("[role='cell']")) return cells;
    if (selector === "img") return direct.map(item => item.image).concat(moreImage);
    if (selector === "a[href]" || selector === "*") return [];
    return [];
  };
  row.closest = selector => {
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    if (selector.includes("table")) return table;
    return null;
  };

  return { row, cell, table, direct, more, coverUrls };
}

function makeTalentHoverCard(coverUrl, title = "达人视频") {
  const image = makeElement("", { tagName: "IMG", currentSrc: coverUrl, src: coverUrl });
  const titleNode = makeElement(title);
  titleNode.className = "videoName-PobG6x";
  const card = makeElement("带货短视频 " + title);
  card.className = "videoTip-yQsYRb";
  card.querySelectorAll = selector => selector === "img" ? [image] : [];
  card.querySelector = selector => selector.includes("videoName") ? titleNode : null;
  image.parentElement = card;
  image.closest = selector => {
    if (selector.includes("videoTip")) return card;
    if (selector.includes("img,video,picture")) return image;
    return null;
  };
  card.closest = selector => selector.includes("videoTip") ? card : null;
  return { card, image };
}

function makeTalentGrid(coverUrls) {
  const list = makeElement("");
  list.className = "coverList-_Ow5UM";
  const items = coverUrls.map(url => {
    const image = makeElement("", { tagName: "IMG", currentSrc: url, src: url });
    const item = makeElement("");
    item.className = "cover-gfn2FX videoItem-M83_mu";
    item.parentElement = list;
    item.querySelectorAll = selector => selector === "img" ? [image] : [];
    item.closest = selector => {
      if (selector.includes("videoItem")) return item;
      if (selector.includes("coverList")) return list;
      return null;
    };
    image.parentElement = item;
    image.closest = selector => {
      if (selector.includes("videoItem")) return item;
      if (selector.includes("coverList")) return list;
      if (selector.includes("img,video,picture")) return image;
      return null;
    };
    return { item, image };
  });
  list.querySelectorAll = selector => {
    if (selector.includes("videoItem")) return items.map(value => value.item);
    if (selector === "img") return items.map(value => value.image);
    return [];
  };
  list.closest = selector => selector.includes("coverList") ? list : null;
  return { list, items };
}

function competitorVideoItem(options = {}) {
  return {
    item_id: options.id || "7672436816733162758",
    item_title: options.title || "竞品详情视频",
    item_cover: options.cover || "https://p6-compass-sign.byteimg.com/tos-cn-v-c9e10a/competitor-one~tplv-origin.image?x-expires=1",
    author_name: options.authorName || "测试达人",
    publish_time: options.publishTime || "08/06 15:14",
    product_id: options.productId || "3834848173516521959"
  };
}

function makeCompetitorVideoTableRow(options = {}) {
  const title = options.title || "竞品详情视频";
  const coverUrl = options.coverUrl || "https://p9-compass-sign.byteimg.com/tos-cn-v-c9e10a/competitor-one~tplv-r3822kbksp-image.image?from=dom";
  const authorName = options.authorName || "测试达人";
  const publishTime = options.publishTime || "08/06 15:14";
  const headers = [makeElement(options.header || "短视频信息"), makeElement("用户支付金额")];
  const table = {
    querySelectorAll(selector) {
      return selector === "thead th" ? headers : [];
    }
  };
  const row = makeElement(title + "\n" + authorName + "\n发布时间\n" + publishTime);
  const cell = makeElement("");
  cell.cellIndex = 0;
  cell.closest = selector => {
    if (selector.includes("table")) return table;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  const coverImage = makeElement("", { tagName: "IMG", currentSrc: coverUrl, src: coverUrl });
  const avatar = makeElement("", {
    tagName: "IMG",
    currentSrc: "https://p11.douyinpic.com/aweme/avatar.webp",
    src: "https://p11.douyinpic.com/aweme/avatar.webp"
  });
  const titleTarget = makeElement(title);
  titleTarget.className = "biz-typography-title-jPAtlF";
  titleTarget.closest = selector => {
    if (selector.includes("[class*='title']")) return titleTarget;
    if (selector.includes("td") || selector.includes("[role='cell']")) return cell;
    if (selector.includes("tr") || selector.includes("[role='row']")) return row;
    return null;
  };
  cell.querySelectorAll = selector => selector === "img" ? [coverImage, avatar] : [];
  row.querySelectorAll = selector => {
    if (selector === "img") return [coverImage, avatar];
    if (selector === "a[href]" || selector === "*") return [];
    if (selector === "td" || selector.includes("[role='cell']")) return [cell];
    return [];
  };
  row.closest = selector => selector.includes("table") ? table : (selector.includes("tr") ? row : null);

  return { row, cell, coverImage, avatar, titleTarget };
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

function createStorageMock(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    _store: store
  };
}

function createHarness(options = {}) {
  const listeners = {};
  const windowListeners = {};
  const requests = [];
  const pendingWindows = [];
  const clipboardWrites = [];
  let clipboard = "old clipboard";
  const storage = options.localStorage || createStorageMock();
  class ResponseMock {
    constructor(url, payload, rawText) {
      this.url = url;
      this.status = 200;
      this.headers = {
        get(name) {
          return name === "content-type" ? "application/json" : "";
        }
      };
      this.payload = payload;
      this.rawText = rawText || JSON.stringify(payload);
    }

    json() {
      return Promise.resolve(this.payload);
    }

    text() {
      return Promise.resolve(this.rawText);
    }

    clone() {
      return new ResponseMock(this.url, this.payload, this.rawText);
    }
  }
  class XMLHttpRequestMock {
    constructor() {
      this.listeners = {};
      this.status = 200;
      this.responseType = "";
      this.responseText = "";
      this.response = "";
      this.headers = {};
    }
    addEventListener(name, listener) {
      (this.listeners[name] || (this.listeners[name] = [])).push(listener);
    }
    open() {}
    send() {}
    getResponseHeader(name) {
      return this.headers[String(name || "").toLowerCase()] || "";
    }
    emit(name) {
      (this.listeners[name] || []).forEach(listener => listener.call(this));
    }
  }

  const pageHref = options.href || "https://compass.jinritemai.com/shop/chance/rank";
  const document = {
    documentElement: {},
    body: {
      innerText: options.bodyText || (pageHref.includes("rank-talent")
        ? "达人榜单 短视频带货榜 TOP20短视频"
        : "排名 1 的旧 ID 7311111111111111111")
    },
    addEventListener(name, handler) {
      listeners[name] = handler;
    },
    querySelectorAll() {
      return [];
    }
  };
  const window = {
    location: { href: pageHref },
    localStorage: storage,
    addEventListener(name, handler) {
      (windowListeners[name] || (windowListeners[name] = [])).push(handler);
    },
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
  window.Response = ResponseMock;
  window.XMLHttpRequest = XMLHttpRequestMock;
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
    storage,
    emitWindow(name, event = {}) {
      (windowListeners[name] || []).forEach(handler => handler(event));
    },
    dispatch(name, target, eventOptions = {}) {
      const event = Object.assign({
        target,
        button: 0,
        defaultPrevented: false,
        propagationStopped: false,
        immediatePropagationStopped: false,
        preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.propagationStopped = true; },
        stopImmediatePropagation() { this.immediatePropagationStopped = true; }
      }, eventOptions);
      if (listeners[name]) listeners[name](event);
      return event;
    },
    click(target, eventOptions = {}) {
      const event = Object.assign({
        target,
        button: 0,
        defaultPrevented: false,
        propagationStopped: false,
        immediatePropagationStopped: false,
        preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.propagationStopped = true; },
        stopImmediatePropagation() { this.immediatePropagationStopped = true; }
      }, eventOptions);
      listeners.click(event);
      return event;
    },
    mouseover(target) {
      const event = { target };
      if (listeners.mouseover) listeners.mouseover(event);
      return event;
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

async function loadTalentRank(harness, authors, query = "page_no=1&operate_type=0") {
  const request = harness.context.window.fetch(
    "/compass_api/shop/mall/market/author_rank?" + query
  );
  harness.requests[harness.requests.length - 1].resolve(response({ data: { list: authors } }));
  await request;
  await flush();
}

async function loadCompetitorVideos(harness, items, query = "product_id=3834848173516521959&page_no=1") {
  const request = harness.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?" + query
  );
  harness.requests[harness.requests.length - 1].resolve(response({ data: { list: items } }));
  await request;
  await flush();
}

async function loadBaiyingGraphicRank(harness, rows, pageNo = 1) {
  const body = JSON.stringify({
    execute_option: {},
    rpc_execute_info: {
      request_body: JSON.stringify({
        date_info: { date_type: 20, begin_date: "2026/08/11 00:00:00", end_date: "2026/08/11 00:00:00" },
        first_cid: "1000003282",
        second_cid: "0",
        page_info: { sort_field: "", is_asc: false, page_no: pageNo, page_size: 10 }
      })
    }
  });
  const request = harness.context.window.fetch(
    "/compass_api/graphic/lander/interface/18598",
    { method: "POST", body }
  );
  harness.requests[harness.requests.length - 1].resolve(response(baiyingGraphicPayload(rows)));
  await request;
  await flush();
}

const tests = [];

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/talent/graphic/graphic-rank",
    bodyText: "图文 图文榜单 图文排行榜 Top100"
  });
  const row = makeBaiyingGraphicTableRow();
  await loadBaiyingGraphicRank(harness, [baiyingGraphicRow()]);

  const coverEvent = harness.click(row.coverImage);
  const titleEvent = harness.click(row.titleTarget);

  assert.equal(harness.pendingWindows.length, 2, "both the Baiying graphic cover and title should open the exact note");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/note/7649281197138406011");
  assert.equal(harness.pendingWindows[1].url, "https://www.douyin.com/note/7649281197138406011");
  assert.equal(coverEvent.defaultPrevented, true);
  assert.equal(titleEvent.defaultPrevented, true);
  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.baiyingGraphicRecordCount, 1);
  assert.equal(state.baiyingGraphicRecords[0].id, "7649281197138406011");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/talent/graphic/graphic-rank",
    bodyText: "图文 图文榜单 图文排行榜 Top100"
  });
  const first = harness.context.window.fetch("/compass_api/graphic/lander/interface/18598", {
    method: "POST",
    body: JSON.stringify({ page_info: { page_no: 1 }, first_cid: "1" })
  });
  const second = harness.context.window.fetch("/compass_api/graphic/lander/interface/18598", {
    method: "POST",
    body: JSON.stringify({ page_info: { page_no: 2 }, first_cid: "1" })
  });
  harness.requests[1].resolve(response(baiyingGraphicPayload([
    baiyingGraphicRow({ id: "7669720462696356281", title: "第二页作品", cover: "https://p6-compass-sign.byteimg.com/page-two.webp" })
  ])));
  await second;
  await flush();
  harness.requests[0].resolve(response(baiyingGraphicPayload([baiyingGraphicRow()] )));
  await first;
  await flush();

  const row = makeBaiyingGraphicTableRow({ title: "第二页作品", coverUrl: "https://p9-compass-sign.byteimg.com/page-two.webp?from=dom" });
  harness.click(row.titleTarget);
  assert.equal(harness.pendingWindows.length, 1, "an older response must not replace the latest Baiying graphic page");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/note/7669720462696356281");
  assert.equal(harness.context.window.__doudianJumpAssistant.getState().activeBaiyingGraphicGeneration, 2);
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/talent/graphic/graphic-rank",
    bodyText: "图文 图文榜单 图文排行榜 Top100"
  });
  const row = makeBaiyingGraphicTableRow({ title: "重复标题", coverUrl: "https://p9-compass-sign.byteimg.com/shared.webp" });
  await loadBaiyingGraphicRank(harness, [
    baiyingGraphicRow({ title: "重复标题", cover: "https://p6-compass-sign.byteimg.com/shared.webp" }),
    baiyingGraphicRow({ id: "7669720462696356281", title: "重复标题", cover: "https://p6-compass-sign.byteimg.com/shared.webp" })
  ]);

  const event = harness.click(row.titleTarget);
  assert.equal(harness.pendingWindows.length, 0, "ambiguous Baiying rows must fail closed");
  assert.equal(event.defaultPrevented, false, "failed matching must preserve the page's own behavior");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank" });
  const row = makeBaiyingGraphicTableRow();
  await loadBaiyingGraphicRank(harness, [baiyingGraphicRow()]);

  harness.click(row.coverImage);
  harness.click(row.titleTarget, { ctrlKey: true });
  assert.equal(harness.pendingWindows.length, 0, "Baiying handling must stay disabled outside its exact route and for modified clicks");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-talent"
  });
  const author = talentAuthor();
  const row = makeTalentTableRow();
  await loadTalentRank(harness, [author]);

  harness.click(row.direct[1].image);

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(
    harness.pendingWindows.length,
    1,
    "the second visible talent video must open exactly once: " + JSON.stringify(state)
  );
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000002");
  assert.equal(state.talentVideoCount, 20);
  assert.equal(state.talentRows[0].videos[19].id, "7000000000000000020");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-talent"
  });
  const request = harness.context.window.fetch(
    "compass_api/shop/mall/market/author_rank?page_no=1&operate_type=0"
  );
  harness.requests[0].resolve(response({ data: { list: [talentAuthor()] } }));
  await request;
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(
    state.talentVideoCount,
    20,
    "a route-relative author_rank request must stay on the dedicated talent parser"
  );
  assert.equal(state.parsedRecordCount, 0);
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-talent"
  });
  const row = makeTalentTableRow();
  const request = harness.context.window.fetch(
    "/compass_api/shop/mall/market/common_rank?page_no=1&operate_type=0"
  );
  harness.requests[0].resolve(response({ data: { list: [talentAuthor()] } }));
  await request;
  await flush();

  harness.click(row.direct[0].image);

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.talentVideoCount, 20, "the live common_rank alias must populate the talent cache");
  assert.equal(state.parsedRecordCount, 0);
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-video"
  });
  const request = harness.context.window.fetch(
    "/compass_api/shop/mall/market/common_rank?page_no=1&operate_type=0"
  );
  harness.requests[0].resolve(response({ data: { list: [talentAuthor()] } }));
  await request;
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.talentVideoCount, 0, "common_rank must not become a talent cache outside rank-talent");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-talent"
  });
  const row = makeTalentTableRow();
  const card = makeTalentHoverCard(row.coverUrls[0], "达人视频 1");
  await loadTalentRank(harness, [talentAuthor()]);

  harness.mouseover(row.direct[0].image);
  harness.click(card.image);

  assert.equal(harness.pendingWindows.length, 1, "the single-video hover card must use its trigger video");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-talent"
  });
  const row = makeTalentTableRow();
  const grid = makeTalentGrid(row.coverUrls);
  await loadTalentRank(harness, [talentAuthor()]);

  harness.mouseover(row.more);
  harness.mouseover(grid.items[19].image);
  harness.click(grid.items[19].image);

  assert.equal(harness.pendingWindows.length, 1, "the twentieth +17 grid video must open exactly once");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000020");
})());

tests.push((async () => {
  const harness = createHarness();
  const row = makeTalentTableRow();
  await loadTalentRank(harness, [talentAuthor()]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 0, "talent video handling must remain disabled outside rank-talent");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const oldRequest = harness.context.window.fetch(
    "/compass_api/shop/mall/market/author_rank?page_no=1&operate_type=0"
  );
  const newRequest = harness.context.window.fetch(
    "/compass_api/shop/mall/market/author_rank?page_no=2&operate_type=0"
  );
  harness.requests[1].resolve(response({
    data: { list: [talentAuthor({ rank: 21, authorName: "新页达人", prefix: "8" })] }
  }));
  await newRequest;
  await flush();
  harness.requests[0].resolve(response({
    data: { list: [talentAuthor({ rank: 1, authorName: "旧页达人", prefix: "7" })] }
  }));
  await oldRequest;
  await flush();

  const row = makeTalentTableRow({
    rank: 21,
    authorName: "新页达人",
    coverUrls: Array.from(
      { length: 20 },
      (_, index) => "https://p6-compass-sign.byteimg.com/talent-8-" + (index + 1) + ".webp?from=dom"
    )
  });
  harness.click(row.direct[1].image);

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.activeTalentGeneration, 2, "an older response must not replace the latest talent request");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/8000000000000000002");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const oldUrl = "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=1&operate_type=0";
  const newUrl = "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=2&operate_type=0";
  const oldRequest = harness.context.window.fetch(oldUrl);
  const newRequest = harness.context.window.fetch(newUrl);

  harness.requests[1].resolve(new harness.context.Response(newUrl, {
    data: { list: [talentAuthor({ rank: 21, authorName: "响应新页达人", prefix: "8" })] }
  }));
  const newResponse = await newRequest;
  await newResponse.json();
  await flush();

  harness.requests[0].resolve(new harness.context.Response(oldUrl, {
    data: { list: [talentAuthor({ rank: 1, authorName: "响应旧页达人", prefix: "7" })] }
  }));
  const oldResponse = await oldRequest;
  await oldResponse.json();
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.match(state.activeTalentContextKey, /page_no=2/, "Response hooks must retain the original request generation");
  assert.equal(state.talentRows[0].authorName, "响应新页达人");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const firstUrl = "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=1";
  const secondUrl = "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=2";
  const firstRequest = harness.context.window.fetch(firstUrl);
  harness.requests[0].resolve(new harness.context.Response(firstUrl, {
    data: { list: [talentAuthor({ authorName: "克隆旧页达人" })] }
  }));
  const firstResponse = await firstRequest;
  const delayedPageClone = firstResponse.clone();
  await flush();

  const secondRequest = harness.context.window.fetch(secondUrl);
  harness.requests[1].resolve(new harness.context.Response(secondUrl, {
    data: { list: [talentAuthor({ rank: 21, authorName: "克隆新页达人", prefix: "8" })] }
  }));
  const secondResponse = await secondRequest;
  await secondResponse.json();
  await flush();

  await delayedPageClone.json();
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.match(state.activeTalentContextKey, /page_no=2/, "page-created clones must retain original request metadata");
  assert.equal(state.talentRows[0].authorName, "克隆新页达人");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const url = "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=1";
  const stringAuthor = talentAuthor({ authorName: "无损 ID 达人" });
  const numericAuthor = JSON.parse(JSON.stringify(stringAuthor));
  numericAuthor.video_list.forEach(video => { video.item_id = Number(video.item_id); });
  const rawText = JSON.stringify({ data: { list: [stringAuthor] } })
    .replace(/"item_id":"(\d{12,24})"/g, '"item_id":$1');
  const request = harness.context.window.fetch(url);
  harness.requests[0].resolve(new harness.context.Response(
    url,
    { data: { list: [numericAuthor] } },
    rawText
  ));
  const responseValue = await request;
  await responseValue.json();
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.talentVideoCount, 20, "a rounded parsed duplicate must not erase lossless raw-text records");
  assert.equal(state.talentRows[0].videos[0].id, "7000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const query = "page_no=1&operate_type=0";
  const oldRow = makeTalentTableRow({ authorName: "同条件旧达人" });
  await loadTalentRank(harness, [talentAuthor({ authorName: "同条件旧达人" })], query);

  const refreshRequest = harness.context.window.fetch(
    "/compass_api/shop/mall/market/author_rank?" + query
  );
  harness.click(oldRow.direct[0].image);
  assert.equal(harness.pendingWindows.length, 0, "a same-key refresh must hide the previous generation while pending");

  harness.requests[harness.requests.length - 1].resolve(response({
    data: { list: [talentAuthor({ authorName: "同条件新达人", prefix: "8" })] }
  }));
  await refreshRequest;
  await flush();

  const newRow = makeTalentTableRow({
    authorName: "同条件新达人",
    coverUrls: Array.from(
      { length: 20 },
      (_, index) => "https://p6-compass-sign.byteimg.com/talent-8-" + (index + 1) + ".webp?from=dom"
    )
  });
  harness.click(newRow.direct[0].image);
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/8000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow();
  await loadTalentRank(harness, [talentAuthor()]);

  const event = harness.click(row.more);

  assert.equal(harness.pendingWindows.length, 0, "+17 itself must retain the Compass popover behavior");
  assert.equal(event.defaultPrevented, false);
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow({
    coverUrls: Array.from({ length: 20 }, (_, index) => "https://example.invalid/wrong-" + index + ".webp")
  });
  await loadTalentRank(harness, [talentAuthor()]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 0, "a row position without matching cover evidence must not jump");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const videos = Array.from({ length: 20 }, (_, index) => talentVideo(index));
  videos[0].item_cover = "https://p3-sign.douyinpic.com/tos-cn-p-0015/same-object-key~tplv-noop.image?x-expires=1";
  const coverUrls = videos.map(video => video.item_cover.replace("?x-expires=1", "?from=dom"));
  coverUrls[0] = "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/same-object-key~tplv-r3822kbksp-image.image?from=dom";
  const row = makeTalentTableRow({ coverUrls });
  await loadTalentRank(harness, [talentAuthor({ videos })]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 1, "CDN and tplv variants of the same media object must match");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow({ rank: 1, authorName: "页面新达人" });
  await loadTalentRank(harness, [talentAuthor({ rank: 1, authorName: "缓存旧达人" })]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 1, "a unique pair of visible covers may prove the row when names differ");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000001");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow({ rank: 1, authorName: "达人旗舰店" });
  await loadTalentRank(harness, [talentAuthor({ rank: 1, authorName: "达人" })]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 1, "cover-pair evidence must not depend on author-name substrings");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow({
    rank: 1,
    authorName: "页面新达人",
    coverUrls: Array.from({ length: 20 }, (_, index) => "https://example.invalid/stale-" + index + ".webp")
  });
  await loadTalentRank(harness, [talentAuthor({ rank: 1, authorName: "缓存旧达人" })]);

  harness.click(row.direct[0].image);

  assert.equal(harness.pendingWindows.length, 0, "rank alone must not bind a row when names and covers differ");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const rowA = makeTalentTableRow({ rank: 1, authorName: "达人甲" });
  const coversB = Array.from(
    { length: 20 },
    (_, index) => "https://p6-compass-sign.byteimg.com/talent-8-" + (index + 1) + ".webp?from=dom"
  );
  const rowB = makeTalentTableRow({ rank: 2, authorName: "达人乙", coverUrls: coversB });
  const gridA = makeTalentGrid(rowA.coverUrls);
  const gridB = makeTalentGrid(rowB.coverUrls);
  await loadTalentRank(harness, [
    talentAuthor({ rank: 1, authorName: "达人甲", prefix: "7" }),
    talentAuthor({ rank: 2, authorName: "达人乙", prefix: "8" })
  ]);

  harness.mouseover(rowA.more);
  harness.mouseover(rowB.more);
  harness.click(gridA.items[19].image);
  assert.equal(harness.pendingWindows.length, 0, "an old portal must not reuse a newer row binding");

  harness.click(gridB.items[19].image);
  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/8000000000000000020");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const videosA = Array.from({ length: 20 }, (_, index) => talentVideo(index, "7"));
  const videosB = Array.from({ length: 20 }, (_, index) => talentVideo(index, "8"));
  videosB[19].item_cover = videosA[19].item_cover;
  const coversA = videosA.map(video => video.item_cover.replace("?x-expires=1", "?from=dom"));
  const coversB = videosB.map(video => video.item_cover.replace("?x-expires=1", "?from=dom"));
  const rowA = makeTalentTableRow({ rank: 1, authorName: "同封面达人甲", coverUrls: coversA });
  const rowB = makeTalentTableRow({ rank: 2, authorName: "同封面达人乙", coverUrls: coversB });
  const oldGrid = makeTalentGrid(coversA);
  await loadTalentRank(harness, [
    talentAuthor({ rank: 1, authorName: "同封面达人甲", videos: videosA }),
    talentAuthor({ rank: 2, authorName: "同封面达人乙", videos: videosB })
  ]);

  harness.mouseover(rowA.more);
  harness.mouseover(rowB.more);
  harness.click(oldGrid.items[19].image);

  assert.equal(harness.pendingWindows.length, 0, "a same-cover old portal must not inherit another row's binding");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const videos = Array.from({ length: 20 }, (_, index) => talentVideo(index));
  videos[5].item_cover = videos[6].item_cover;
  const coverUrls = videos.map(video => video.item_cover.replace("?x-expires=1", "?from=dom"));
  const row = makeTalentTableRow({ coverUrls });
  const grid = makeTalentGrid(coverUrls);
  await loadTalentRank(harness, [talentAuthor({ videos })]);

  harness.mouseover(row.more);
  harness.click(grid.items[5].image);

  assert.equal(harness.pendingWindows.length, 1, "duplicate covers must still resolve by the bound grid position");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000006");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const videos = Array.from({ length: 20 }, (_, index) => talentVideo(index));
  videos[1].item_cover = videos[0].item_cover;
  const coverUrls = videos.map(video => video.item_cover.replace("?x-expires=1", "?from=dom"));
  const row = makeTalentTableRow({ coverUrls });
  const staleCard = makeTalentHoverCard(coverUrls[0], videos[0].item_title);
  const currentCard = makeTalentHoverCard(coverUrls[1], videos[1].item_title);
  await loadTalentRank(harness, [talentAuthor({ videos })]);

  harness.mouseover(row.direct[0].image);
  harness.mouseover(row.direct[1].image);
  harness.click(staleCard.image);
  assert.equal(harness.pendingWindows.length, 0, "a stale same-cover hover card must not use the latest position");

  harness.click(currentCard.image);
  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7000000000000000002");
})());

tests.push((async () => {
  const harness = createHarness({ href: "https://compass.jinritemai.com/shop/chance/rank-talent" });
  const row = makeTalentTableRow();
  await loadTalentRank(harness, [talentAuthor()]);

  harness.click(row.direct[0].image, { ctrlKey: true });

  assert.equal(harness.pendingWindows.length, 0, "modified clicks must remain untouched");
})());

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

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const repeatedTitle = "防晒啊出游军训都要涂#植物妈妈";
  const first = competitorVideoItem({
    id: "7672436816733162758",
    title: repeatedTitle,
    cover: "https://p6-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-one~tplv-origin.image?x-expires=1"
  });
  const second = competitorVideoItem({
    id: "7673428318649126185",
    title: repeatedTitle,
    cover: "https://p3-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-two~tplv-origin.image?x-expires=2",
    publishTime: "08/07 01:19"
  });
  const row = makeCompetitorVideoTableRow({
    title: repeatedTitle,
    coverUrl: "https://p9-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-two~tplv-r3822kbksp-image.image?from=dom",
    publishTime: "08/07 01:19"
  });
  await loadCompetitorVideos(harness, [first, second]);

  const event = harness.click(row.titleTarget);
  const state = harness.context.window.__doudianJumpAssistant.getState();

  assert.equal(
    harness.pendingWindows.length,
    1,
    "a competitor-detail video title must open the video proven by its row cover: " + JSON.stringify(state)
  );
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7673428318649126185");
  assert.equal(event.defaultPrevented, true);
  assert.equal(state.competitorVideoCount, 2);
  assert.equal(state.parsedRecordCount, 0, "competitor videos must stay out of the generic ranking cache");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const item = competitorVideoItem({
    id: "7672436816733162758",
    title: "仅从 Response 读取的视频"
  });
  const url = "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959&page_no=1";
  const externalResponse = new harness.context.Response(url, { data: { list: [item] } });

  await externalResponse.json();
  await flush();

  const row = makeCompetitorVideoTableRow({ title: item.item_title });
  harness.click(row.titleTarget);
  const state = harness.context.window.__doudianJumpAssistant.getState();

  assert.equal(state.competitorVideoCount, 1, "response-only reads must populate the competitor-video cache");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7672436816733162758");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const xhr = new harness.context.window.XMLHttpRequest();
  xhr.open(
    "GET",
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959"
  );
  xhr.responseText = JSON.stringify({ data: { list: [competitorVideoItem()] } });
  xhr.response = xhr.responseText;
  xhr.headers = {
    "content-type": "application/json",
    "content-length": "2000000"
  };
  xhr.send();
  xhr.emit("loadend");

  assert.equal(
    harness.context.window.__doudianJumpAssistant.getState().competitorVideoCount,
    1,
    "a readable small XHR body must use its actual size instead of a stale encoded content-length"
  );
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const xhr = new harness.context.window.XMLHttpRequest();
  xhr.open(
    "GET",
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959"
  );
  const responseText = JSON.stringify({ data: { list: [competitorVideoItem()] } });
  let responseTextReads = 0;
  Object.defineProperty(xhr, "responseText", {
    configurable: true,
    get() {
      responseTextReads += 1;
      return responseTextReads === 1 ? responseText : "";
    }
  });
  xhr.response = "";
  xhr.headers = { "content-type": "application/json" };
  xhr.send();
  xhr.emit("loadend");

  assert.equal(responseTextReads, 1, "the security SDK response getter must be read only once");
  assert.equal(
    harness.context.window.__doudianJumpAssistant.getState().competitorVideoCount,
    1,
    "the single responseText snapshot must be reused for parsing"
  );
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const Xhr = harness.context.window.XMLHttpRequest;
  for (let index = 0; index < 4; index += 1) {
    const previousOpen = Xhr.prototype.open;
    const previousSend = Xhr.prototype.send;
    Xhr.prototype.open = function () { return previousOpen.apply(this, arguments); };
    Xhr.prototype.send = function () { return previousSend.apply(this, arguments); };
  }

  const xhr = new Xhr();
  xhr.open(
    "GET",
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959"
  );
  xhr.responseText = JSON.stringify({ data: { list: [competitorVideoItem()] } });
  xhr.response = xhr.responseText;
  xhr.headers = { "content-type": "application/json" };
  xhr.send();

  assert.equal(
    (xhr.listeners.loadend || []).length,
    1,
    "one XHR instance must register only one parser across nested security wrappers"
  );
  xhr.emit("loadend");
  assert.equal(harness.context.window.__doudianJumpAssistant.getState().competitorVideoCount, 1);
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  class SecurityWrappedXhr {
    addEventListener() {}
    open() {}
    send() {}
  }
  class SecurityWrappedResponse {
    clone() { return this; }
    json() { return Promise.resolve({}); }
    text() { return Promise.resolve(""); }
  }

  harness.context.window.XMLHttpRequest = SecurityWrappedXhr;
  harness.context.window.Response = SecurityWrappedResponse;

  assert.equal(
    SecurityWrappedXhr.prototype.open.__doudianJumpHook,
    "xhr-open",
    "replacing the XMLHttpRequest constructor must immediately reinstall the request hook"
  );
  assert.equal(
    SecurityWrappedResponse.prototype.json.__doudianJumpHook,
    "response-json",
    "replacing the Response constructor must immediately reinstall the body hook"
  );
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  class DefinePropertyWrappedXhr {
    addEventListener() {}
    open() {}
    send() {}
  }
  class DefinePropertyWrappedResponse {
    clone() { return this; }
    json() { return Promise.resolve({}); }
    text() { return Promise.resolve(""); }
  }
  Object.defineProperty(harness.context.window, "XMLHttpRequest", {
    configurable: true,
    writable: true,
    value: DefinePropertyWrappedXhr
  });
  Object.defineProperty(harness.context.window, "Response", {
    configurable: true,
    writable: true,
    value: DefinePropertyWrappedResponse
  });

  harness.dispatch("pointerdown", makeElement("视频分析"));

  assert.equal(
    DefinePropertyWrappedXhr.prototype.open.__doudianJumpHook,
    "xhr-open",
    "a captured user interaction must restore hooks replaced through defineProperty"
  );
  assert.equal(
    DefinePropertyWrappedResponse.prototype.json.__doudianJumpHook,
    "response-json"
  );

  class SecondSecurityWrappedXhr {
    addEventListener() {}
    open() {}
    send() {}
  }
  harness.context.window.XMLHttpRequest = SecondSecurityWrappedXhr;
  assert.equal(
    SecondSecurityWrappedXhr.prototype.open.__doudianJumpHook,
    "xhr-open",
    "the restored constructor guard must catch replacements after pointerdown"
  );
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const oldRequest = harness.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959&page_no=1"
  );
  const newRequest = harness.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959&page_no=2"
  );
  const current = competitorVideoItem({
    id: "7688888888888888888",
    title: "当前页视频",
    cover: "https://p6-compass-sign.byteimg.com/current-video.webp"
  });
  harness.requests[1].resolve(response({ data: { list: [current] } }));
  await newRequest;
  await flush();
  harness.requests[0].resolve(response({ data: { list: [competitorVideoItem({
    id: "7677777777777777777",
    title: "旧页视频",
    cover: "https://p6-compass-sign.byteimg.com/old-video.webp"
  })] } }));
  await oldRequest;
  await flush();

  const row = makeCompetitorVideoTableRow({
    title: "当前页视频",
    coverUrl: "https://p9-compass-sign.byteimg.com/current-video.webp?from=dom"
  });
  harness.click(row.titleTarget);
  const state = harness.context.window.__doudianJumpAssistant.getState();

  assert.match(state.activeCompetitorVideoContextKey, /page_no=2/, "an older response must not replace the current page");
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7688888888888888888");
})());

tests.push((async () => {
  const href = "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959";
  const harness = createHarness({ href });
  const item = competitorVideoItem();
  const row = makeCompetitorVideoTableRow();
  await loadCompetitorVideos(harness, [item]);

  harness.click(row.titleTarget, { ctrlKey: true });
  assert.equal(harness.pendingWindows.length, 0, "modified clicks must retain the page's native behavior");

  harness.context.window.location.href = "https://compass.jinritemai.com/shop/chance/rank-product";
  harness.click(row.titleTarget);
  assert.equal(harness.pendingWindows.length, 0, "the competitor video handler must stay disabled outside the detail route");

  harness.context.window.location.href = href;
  const wrongColumn = makeCompetitorVideoTableRow({ header: "商品信息" });
  harness.click(wrongColumn.titleTarget);
  assert.equal(harness.pendingWindows.length, 0, "a title outside the short-video column must not be claimed");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const repeatedTitle = "同封面同标题视频";
  const row = makeCompetitorVideoTableRow({
    title: repeatedTitle,
    coverUrl: "https://p9-compass-sign.byteimg.com/shared-competitor.webp"
  });
  await loadCompetitorVideos(harness, [
    competitorVideoItem({
      id: "7671111111111111111",
      title: repeatedTitle,
      cover: "https://p6-compass-sign.byteimg.com/shared-competitor.webp"
    }),
    competitorVideoItem({
      id: "7672222222222222222",
      title: repeatedTitle,
      cover: "https://p3-compass-sign.byteimg.com/shared-competitor.webp"
    })
  ]);

  const event = harness.click(row.titleTarget);
  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(harness.pendingWindows.length, 0, "ambiguous row evidence must never open either video");
  assert.equal(event.defaultPrevented, false, "failed matching must preserve the page's own click behavior");
  assert.equal(state.lastCompetitorVideoMatch.reason, "competitor_video_ambiguous");
})());

tests.push((async () => {
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3834848173516521959"
  });
  const url = "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959&page_no=1";
  const exact = competitorVideoItem({ id: "7672436816733162758" });
  const rounded = JSON.parse(JSON.stringify(exact));
  rounded.item_id = Number(exact.item_id);
  const rawText = JSON.stringify({ data: { list: [exact] } })
    .replace(/"item_id":"(\d{12,24})"/g, '"item_id":$1');
  const request = harness.context.window.fetch(url);
  harness.requests[0].resolve(new harness.context.Response(
    url,
    { data: { list: [rounded] } },
    rawText
  ));
  const responseValue = await request;
  await responseValue.json();
  await flush();

  const state = harness.context.window.__doudianJumpAssistant.getState();
  assert.equal(state.competitorVideoCount, 1, "a rounded parsed duplicate must not erase the lossless video record");
  assert.equal(state.competitorVideoRecords[0].id, "7672436816733162758");
})());

tests.push((async () => {
  // Competitor video with video_ref resolves on demand via entity_by_ref and caches for repeat clicks
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3853389940381581404"
  });
  const ref = "k1.9zxsECFtUAbw_BNk-EihYdIZHwwmFhGCvuMfg-qXERymJfkjVg";
  const listReq = harness.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404"
  );
  harness.requests[0].resolve(response({
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "测试达人" },
          video_id: "",
          video_image: "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/ref-cover~tplv-origin.image",
          video_ref: ref,
          video_title: "竞品 ref 视频标题"
        }
      }
    }]
  }));
  await listReq;
  await flush();

  const row = makeCompetitorVideoTableRow({
    title: "竞品 ref 视频标题",
    coverUrl: "https://p3-compass-sign.byteimg.com/tos-cn-p-0015/ref-cover~tplv-r3822kbksp-image.image"
  });
  const event1 = harness.click(row.titleTarget);
  assert.equal(event1.defaultPrevented, true);
  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(harness.pendingWindows[0].url, "about:blank");
  assert.equal(harness.requests.length, 2, "clicking an unresolved video_ref must call entity_by_ref once");
  assert.match(harness.requests[1].url, /entity_by_ref/);

  harness.requests[1].resolve(response({
    st: 0,
    remaining_cnt: 198,
    entity: { cell_type: 52, video: { video_id: "7694647916601806118", play_url: "https://example.com/v.mp4" } }
  }));
  await flush();
  await flush();

  assert.equal(
    harness.pendingWindows[0].location.href,
    "https://www.douyin.com/video/7694647916601806118",
    "resolved video_id must navigate the synchronously opened tab"
  );

  // Second click must reuse cached video_id with zero extra entity_by_ref calls
  harness.click(row.titleTarget);
  assert.equal(harness.requests.length, 2, "repeat click must hit resolvedVideoRefs cache without burning quota");
  assert.equal(harness.pendingWindows.length, 2);
  assert.equal(harness.pendingWindows[1].url, "https://www.douyin.com/video/7694647916601806118");
})());

tests.push((async () => {
  // On rank-video (视频销量榜): clicking video cover passes through to native player,
  // while clicking the title resolves video_ref (and closes blank tab cleanly on failure).
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-video"
  });
  const ref = "k1.FailedRefToken1234567890abcd";
  const listReq = harness.context.window.fetch("/compass_api/shop/video/video_rank/bring_good_flow_hot_v2");
  harness.requests[0].resolve(response({
    data: {
      list: [{
        video: {
          video_title: "失败解析视频标题",
          video_cover: "https://p9-compass-sign.byteimg.com/tos-cn-v/fail-cover.webp",
          video_ref: ref
        }
      }]
    }
  }));
  await listReq;
  await flush();

  const img = makeElement("", {
    tagName: "IMG",
    currentSrc: "https://p3-compass-sign.byteimg.com/tos-cn-v/fail-cover.webp",
    src: "https://p3-compass-sign.byteimg.com/tos-cn-v/fail-cover.webp",
    isContent: true
  });
  const titleEl = makeElement("失败解析视频标题", { isContent: true });
  const row = makeRow(null, img);
  row.innerText = "失败解析视频标题";
  img.closest = selector => selector.includes("tr") ? row : (selector.includes("img,video,picture") ? img : null);
  titleEl.closest = selector => {
    if (selector.includes("tr")) return row;
    if (selector.includes("[class*='title']") || selector.includes("img,video,picture")) return titleEl;
    return null;
  };

  // Step 1: clicking video cover on 视频销量榜 must pass through so native player plays first
  const coverEvent = harness.click(img);
  assert.equal(coverEvent.defaultPrevented, false, "clicking video cover on rank-video must pass through to native player");
  assert.equal(harness.pendingWindows.length, 0);
  assert.equal(harness.requests.length, 1);

  // Step 2: clicking video title resolves video_ref; if resolution fails, blank tab closes cleanly
  const titleEvent = harness.click(titleEl);
  assert.equal(titleEvent.defaultPrevented, true);
  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(harness.requests.length, 2);
  harness.requests[1].resolve(response({ st: 0, entity: { video: { video_id: "" } } }));
  await flush();
  await flush();

  assert.equal(harness.pendingWindows[0].closed, true, "blank tab must close when entity_by_ref yields no video_id");
})());

tests.push((async () => {
  // On rank-product: clicking 带货短视频 thumbnail passes through to native player,
  // passive entity_by_ref caches play_url -> video_id, and clicking floating player title jumps with 0 extra fetches!
  const harness = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product"
  });

  // 1. Clicking thumbnail in 带货短视频 must NOT be intercepted
  const headers = [makeElement("排名"), makeElement("商品"), makeElement("带货短视频")];
  const table = { querySelectorAll: s => s === "thead th" ? headers : [] };
  const row = makeElement("1 蜜柚羽绒服");
  const cell = makeElement("");
  cell.cellIndex = 2;
  cell.closest = s => s.includes("table") ? table : (s.includes("tr") ? row : null);
  const thumb = makeElement("", { tagName: "IMG", isContent: true, currentSrc: "https://p9-compass-sign.byteimg.com/thumb.webp" });
  thumb.closest = s => {
    if (s.includes("td") || s.includes("[role='cell']")) return cell;
    if (s.includes("tr")) return row;
    if (s.includes("img,video,picture")) return thumb;
    return null;
  };
  const thumbEvent = harness.click(thumb);
  assert.equal(thumbEvent.defaultPrevented, false, "clicking 带货短视频 thumbnail must pass through for native player");
  assert.equal(harness.pendingWindows.length, 0);

  // 2. Native player calls entity_by_ref; our passive hook caches play_url -> video_id
  const playUrl = "https://v11-cold.douyinvod.com/abc/def/video/tos/cn/tos-cn-ve-15/o8QsIgAP92I9/?a=1128&sig=1";
  const xhr = new harness.context.window.XMLHttpRequest();
  xhr.open("POST", "/compass_api/shop/common/market/entity_by_ref");
  xhr.responseText = JSON.stringify({
    st: 0,
    remaining_cnt: 193,
    entity: { cell_type: 52, video: { play_url: playUrl, video_id: "7707467444433500617" } }
  });
  xhr.response = xhr.responseText;
  xhr.headers = { "content-type": "application/json" };
  xhr.send(JSON.stringify({ ref: "k1.uG6_z0nXIkbT7N4tm9y2vOjBWdkspeT99", access_type: 1 }));
  xhr.emit("loadend");

  // 3. Clicking floating player title opens exact Douyin video with 0 extra fetch calls
  const videoEl = makeElement("", {
    tagName: "VIDEO",
    currentSrc: "https://v26-chd.douyinvod.com/other/sig/video/tos/cn/tos-cn-ve-15/o8QsIgAP92I9/?a=1128&sig=2"
  });
  const container = makeElement("");
  container.querySelector = s => s === "video" ? videoEl : null;
  const titleEl = makeElement("小小家的王炸爆款排骨羽绒服");
  titleEl.closest = s => {
    if (s.includes("dorami-video-container")) return container;
    if (s.includes("dorami-video-title") || s.includes("dorami-video-header")) return titleEl;
    return null;
  };
  const closeBtn = makeElement("X", { tagName: "BUTTON" });
  closeBtn.closest = s => {
    if (s.includes("dorami-video-container")) return container;
    if (s.includes("button")) return closeBtn;
    return null;
  };

  const closeEvent = harness.click(closeBtn);
  assert.equal(closeEvent.defaultPrevented, false, "clicking close button on floating player must not jump");
  assert.equal(harness.pendingWindows.length, 0);

  const titleEvent = harness.click(titleEl);
  assert.equal(titleEvent.defaultPrevented, true, "clicking floating player title must jump");
  assert.equal(harness.pendingWindows.length, 1);
  assert.equal(harness.pendingWindows[0].url, "https://www.douyin.com/video/7707467444433500617");
  assert.equal(harness.requests.length, 0, "jumping from floating player title must consume 0 extra entity_by_ref quota");

  // 4. Graphic preview modal inside dorami-video-container without a <video> element must NOT jump to cached video
  const graphicContainer = makeElement("");
  graphicContainer.querySelector = () => null;
  const graphicTitleEl = makeElement("图文预览标题");
  graphicTitleEl.closest = s => {
    if (s.includes("dorami-video-container")) return graphicContainer;
    if (s.includes("dorami-video-title") || s.includes("dorami-video-header")) return graphicTitleEl;
    return null;
  };
  const graphicEvent = harness.click(graphicTitleEl);
  assert.equal(graphicEvent.defaultPrevented, false, "non-video dorami preview must not jump to a previous video");
  assert.equal(harness.pendingWindows.length, 1);
})());

tests.push((async () => {
  // Persistent local cache: survives full page refresh for same video_ref, rotated video_ref (cover+title), and play_url without storing signed query params
  const sharedStorage = createStorageMock();
  const originalRef = "k1.PersistOriginRef1234567890ab";
  const rotatedRef = "k1.PersistRotatedRef9876543210z";
  const coverBase = "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/persist-cover-01~tplv-origin.image";

  // Session 1: resolve once via entity_by_ref
  const h1 = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3853389940381581404",
    localStorage: sharedStorage
  });
  const req1 = h1.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404"
  );
  h1.requests[0].resolve(response({
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "持久化达人" },
          video_id: "",
          video_image: coverBase + "?x-signature=secret_sig_1&x-expires=1799999999",
          video_ref: originalRef,
          video_title: "跨刷新缓存验证视频"
        }
      }
    }]
  }));
  await req1;
  await flush();

  const row1 = makeCompetitorVideoTableRow({
    title: "跨刷新缓存验证视频",
    coverUrl: "https://p3-compass-sign.byteimg.com/tos-cn-p-0015/persist-cover-01~tplv-r3822kbksp-image.image?x-signature=dom_sig"
  });
  h1.click(row1.titleTarget);
  assert.equal(h1.requests.length, 2, "first session click must call entity_by_ref once");
  h1.requests[1].resolve(response({
    st: 0,
    remaining_cnt: 199,
    entity: {
      cell_type: 52,
      video: {
        video_id: "7699999911111122222",
        play_url: "https://v11-cold.douyinvod.com/a/b/video/tos/cn/tos-cn-ve-15/persistStream1/?a=1128&x-signature=signed_token"
      }
    }
  }));
  await flush();
  await flush();

  const persistedRaw = sharedStorage.getItem("__doudian_jump_video_cache_v1");
  assert.ok(persistedRaw, "resolved video must be persisted to localStorage");
  assert.equal(/x-signature|signed_token|x-expires/i.test(persistedRaw), false, "persisted cache must never store signed query parameters");

  // Session 2: fresh harness (simulates browser refresh) with SAME video_ref -> 0 entity_by_ref calls
  const h2 = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3853389940381581404",
    localStorage: sharedStorage
  });
  const req2 = h2.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404"
  );
  h2.requests[0].resolve(response({
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "持久化达人" },
          video_id: "",
          video_image: coverBase + "?x-signature=secret_sig_2",
          video_ref: originalRef,
          video_title: "跨刷新缓存验证视频"
        }
      }
    }]
  }));
  await req2;
  await flush();

  const row2 = makeCompetitorVideoTableRow({
    title: "跨刷新缓存验证视频",
    coverUrl: "https://p6-compass-sign.byteimg.com/tos-cn-p-0015/persist-cover-01~tplv-r3822kbksp-image.image?x-signature=dom_sig_2"
  });
  h2.click(row2.titleTarget);
  assert.equal(h2.requests.length, 1, "after page refresh, clicking cached video_ref must trigger 0 entity_by_ref calls");
  assert.equal(h2.pendingWindows.length, 1);
  assert.equal(h2.pendingWindows[0].url, "https://www.douyin.com/video/7699999911111122222");
  assert.equal(h2.context.window.__doudianJumpAssistant.getState().cacheHitOpens, 1);

  // Session 3: fresh harness with ROTATED video_ref -> falls back to persisted cover+title media fingerprint -> 0 entity_by_ref calls
  const h3 = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3853389940381581404",
    localStorage: sharedStorage
  });
  const req3 = h3.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404"
  );
  h3.requests[0].resolve(response({
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "持久化达人" },
          video_id: "",
          video_image: coverBase + "?x-signature=secret_sig_3",
          video_ref: rotatedRef,
          video_title: "跨刷新缓存验证视频"
        }
      }
    }]
  }));
  await req3;
  await flush();

  const row3 = makeCompetitorVideoTableRow({
    title: "跨刷新缓存验证视频",
    coverUrl: "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/persist-cover-01~tplv-r3822kbksp-image.image"
  });
  h3.click(row3.titleTarget);
  assert.equal(h3.requests.length, 1, "rotated video_ref with identical cover+title must hit persisted media cache with 0 entity_by_ref calls");
  assert.equal(h3.pendingWindows.length, 1);
  assert.equal(h3.pendingWindows[0].url, "https://www.douyin.com/video/7699999911111122222");

  // Also verify persisted play_url works for floating player title after refresh without needing fresh entity_by_ref
  const videoEl = makeElement("", {
    tagName: "VIDEO",
    currentSrc: "https://v26-chd.douyinvod.com/c/d/video/tos/cn/tos-cn-ve-15/persistStream1/?a=1128&sig=fresh"
  });
  const container = makeElement("");
  container.querySelector = s => s === "video" ? videoEl : null;
  const titleEl = makeElement("跨刷新缓存验证视频");
  titleEl.closest = s => {
    if (s.includes("dorami-video-container")) return container;
    if (s.includes("dorami-video-title") || s.includes("dorami-video-header")) return titleEl;
    return null;
  };
  h3.click(titleEl);
  assert.equal(h3.pendingWindows.length, 2);
  assert.equal(h3.pendingWindows[1].url, "https://www.douyin.com/video/7699999911111122222");
})());

tests.push((async () => {
  // Cross-tab storage sync + expired/corrupt cache resilience + QuotaExceededError fallback
  const sharedStorage = createStorageMock();
  const ref = "k1.CrossTabSyncRef1234567890xy";

  // Seed corrupt JSON first -> harness must boot cleanly without throwing
  sharedStorage.setItem("__doudian_jump_video_cache_v1", "{bad-json");
  const tabB = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product/detail?product_id=3853389940381581404",
    localStorage: sharedStorage
  });
  const reqB = tabB.context.window.fetch(
    "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404"
  );
  tabB.requests[0].resolve(response({
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "跨页签达人" },
          video_id: "",
          video_image: "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/crosstab-cover~tplv-origin.image",
          video_ref: ref,
          video_title: "跨标签同步视频"
        }
      }
    }]
  }));
  await reqB;
  await flush();

  // Simulate Tab A writing a fresh entry + one expired entry (> 30 days) into sharedStorage
  const expiredAt = Date.now() - (40 * 24 * 60 * 60 * 1000);
  sharedStorage.setItem("__doudian_jump_video_cache_v1", JSON.stringify({
    version: 1,
    refs: [
      ["k1.ExpiredOldRef1234567890abcd", "7111111111111111111", expiredAt],
      [ref, "7688888822222233333", Date.now()]
    ],
    playUrls: [],
    mediaKeys: []
  }));
  tabB.emitWindow("storage", { key: "__doudian_jump_video_cache_v1" });

  const stateB = tabB.context.window.__doudianJumpAssistant.getState();
  assert.equal(stateB.resolvedVideoRefCount, 1, "expired entries must be ignored while fresh cross-tab entries load");

  const rowB = makeCompetitorVideoTableRow({
    title: "跨标签同步视频",
    coverUrl: "https://p3-compass-sign.byteimg.com/tos-cn-p-0015/crosstab-cover~tplv-r3822kbksp-image.image"
  });
  tabB.click(rowB.titleTarget);
  assert.equal(tabB.requests.length, 1, "cross-tab synced entry must open with 0 entity_by_ref calls");
  assert.equal(tabB.pendingWindows.length, 1);
  assert.equal(tabB.pendingWindows[0].url, "https://www.douyin.com/video/7688888822222233333");

  // QuotaExceededError on first write must trim/retry or fail gracefully without breaking jumps
  let writes = 0;
  const flakyStorage = {
    getItem: () => null,
    setItem() {
      writes += 1;
      throw new Error("QuotaExceededError");
    }
  };
  const hQuota = createHarness({
    href: "https://compass.jinritemai.com/shop/chance/rank-product",
    localStorage: flakyStorage
  });
  const xhr = new hQuota.context.window.XMLHttpRequest();
  xhr.open("POST", "/compass_api/shop/common/market/entity_by_ref");
  xhr.responseText = JSON.stringify({
    st: 0,
    entity: { cell_type: 52, video: { play_url: "https://v11.douyinvod.com/video/tos/cn/q1/", video_id: "7677777733333344444" } }
  });
  xhr.response = xhr.responseText;
  xhr.headers = { "content-type": "application/json" };
  xhr.send(JSON.stringify({ ref: "k1.QuotaFallbackRef1234567890", access_type: 1 }));
  xhr.emit("loadend");
  assert.equal(hQuota.context.window.__doudianJumpAssistant.getState().resolvedVideoRefCount, 1, "storage quota failure must not break in-memory caching");
  assert.ok(writes >= 2, "persistVideoCache should attempt a trimmed retry on QuotaExceededError");
})());

Promise.all(tests).then(() => {
  console.log("xhr tests passed");
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
