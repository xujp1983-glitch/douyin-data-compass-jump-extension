const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8")
);

assert.deepEqual(manifest.content_scripts, [{
  matches: ["https://compass.jinritemai.com/*"],
  js: ["core.js", "xhr.js"],
  run_at: "document_start",
  all_frames: false,
  world: "MAIN"
}]);
assert.equal(manifest.background, undefined);
assert.equal(manifest.permissions, undefined);
assert.equal(manifest.web_accessible_resources, undefined);

console.log("loader tests passed");
