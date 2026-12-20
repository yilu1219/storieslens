const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("returning to a saved story syncs edits without erasing its artwork", async () => {
  const values = new Map([
    ["storieslens_cloud_project_id", "saved-project"],
    ["storieslens_creator_setup", JSON.stringify({ mode: "solo", storyLanguage: "en", createdAt: "2026-01-01" })],
    ["storieslens_story_dna", JSON.stringify({ inspiration: "My drawing", storyTitle: "Zombie Attack" })],
    ["storieslens_student_visual_write", JSON.stringify({ storyTitle: "Zombie Attack", draft: "The boat falls.", savedAt: "2026-01-02" })]
  ]);
  const requests = [];
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "platform-client.js"), "utf8"), {
    window,
    document: { readyState: "loading", addEventListener() {}, dispatchEvent() {} },
    CustomEvent: class { constructor() {} },
    localStorage: { getItem: (key) => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) },
    fetch: async (url, options) => {
      requests.push({ url, body: JSON.parse(options.body) });
      return { ok: true, headers: { get: () => "application/json" }, json: async () => ({ project: { id: "saved-project" } }) };
    }
  });
  const platform = window.StoriesLensPlatform;
  assert.equal(platform.localSnapshot().clientSnapshot.savedAt, "2026-01-02");
  await platform.syncLocalProject();
  await platform.syncLocalProject();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/api/projects/saved-project");
  assert.equal(requests[0].body.title, "Zombie Attack");
  assert.equal(requests[0].body.draft, "The boat falls.");
  assert.equal("coverImageUrl" in requests[0].body, false);
  assert.equal("scenes" in requests[0].body, false);
});
