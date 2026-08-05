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
    innerText: text,
    textContent: text,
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
  let clipboard = "old clipboard";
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
    open() {
      const pending = { closed: false, location: { href: "" }, close() { this.closed = true; } };
      pendingWindows.push(pending);
      return pending;
    },
    console: { log() {}, warn() {}, error() {} }
  };
  const context = {
    window,
    document,
    XMLHttpRequest: XMLHttpRequestMock,
    URL,
    URLSearchParams,
    navigator: { clipboard: { readText: () => Promise.resolve(clipboard) } },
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
    pendingWindows,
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
  assert.equal(harness.pendingWindows[0].closed, true, "the cancelled click must not leave a blank tab open");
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

Promise.all(tests).then(() => {
  console.log("xhr tests passed");
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
