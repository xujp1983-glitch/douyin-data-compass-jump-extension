const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "loader.js"), "utf8");
const appended = [];
const messages = [];
const root = {
  appendChild(script) {
    appended.push(script.src);
    script.onload();
  }
};
const context = {
  window: {},
  document: {
    documentElement: root,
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
      getURL(file) {
        return "chrome-extension://test/" + file;
      },
      sendMessage() {
        messages.push("unexpected background injection");
      }
    }
  },
  console: { error() {} },
  setTimeout
};

vm.runInNewContext(source, context, { filename: "loader.js" });

assert.deepEqual(Array.from(appended), [
  "chrome-extension://test/core.js",
  "chrome-extension://test/xhr.js"
]);
assert.deepEqual(messages, []);
assert.equal(context.window.__doudianJumpLoaderInstalled, true);
console.log("loader tests passed");
