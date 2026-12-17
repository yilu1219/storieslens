const assert = require("node:assert/strict");
const test = require("node:test");
const { parseRequestUrl } = require("../request-url");

test("a malformed request target cannot terminate the web server", () => {
  assert.equal(parseRequestUrl("//", "www.storieslens.com"), null);
  assert.equal(parseRequestUrl("///", "www.storieslens.com"), null);
  assert.equal(parseRequestUrl("/", "[bad-host"), null);
  assert.equal(parseRequestUrl(null, "www.storieslens.com"), null);

  const valid = parseRequestUrl("/api/family-book/pricing?locale=en", "www.storieslens.com");
  assert.equal(valid.pathname, "/api/family-book/pricing");
  assert.equal(valid.searchParams.get("locale"), "en");
});
