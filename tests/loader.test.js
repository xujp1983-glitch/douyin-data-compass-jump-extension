const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

assert.deepEqual(manifest.content_scripts, [{
  matches: ["https://compass.jinritemai.com/*"],
  js: ["loader.js"],
  run_at: "document_start",
  all_frames: false
}]);
assert.equal(manifest.background, undefined);
assert.equal(manifest.permissions, undefined);
assert.deepEqual(manifest.web_accessible_resources, [{
  resources: ["core.js", "xhr.js"],
  matches: ["https://compass.jinritemai.com/*"]
}]);

const source = fs.readFileSync(path.join(root, "loader.js"), "utf8");
const appended = [];
const listeners = {};
let reloads = 0;
const rootElement = {
  appendChild(script) {
    appended.push(script.src);
    script.onload();
  }
};
const context = {
  window: {},
  document: {
    documentElement: rootElement,
    addEventListener(type, listener) {
      listeners[type] = listener;
    },
    createElement() {
      return {
        async: true,
        remove() {},
        onload: null,
        onerror: null
      };
    }
  },
  chrome: {
    runtime: {
      getManifest() {
        return { version: "0.0.14" };
      },
      getURL(file) {
        return "chrome-extension://test/" + file;
      },
      reload() {
        reloads += 1;
      }
    }
  },
  console: { error() {} },
  setTimeout
};

vm.runInNewContext(source, context, { filename: "loader.js" });

assert.deepEqual(appended, [
  "chrome-extension://test/core.js?v=0.0.14",
  "chrome-extension://test/xhr.js?v=0.0.14"
]);
assert.equal(context.window.__doudianJumpLoaderInstalled, true);

listeners.keydown({
  isTrusted: false,
  ctrlKey: true,
  altKey: true,
  shiftKey: true,
  code: "KeyR"
});
assert.equal(reloads, 0, "page-created keyboard events must not reload the extension");

listeners.keydown({
  isTrusted: true,
  ctrlKey: true,
  altKey: true,
  shiftKey: true,
  code: "KeyR",
  preventDefault() {},
  stopImmediatePropagation() {}
});
assert.equal(reloads, 1, "the trusted developer shortcut must reload the extension");

console.log("loader tests passed");
