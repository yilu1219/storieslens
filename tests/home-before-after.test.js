const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file));

test("Book choice shows authentic Kiwi original and finished art without a full child name", () => {
  const html = read("index.html").toString();
  const section = html.match(/<article class="choice-card book-card">[\s\S]*?<\/article>/)?.[0] || "";
  assert.match(section, /ORIGINAL/);
  assert.match(section, /BOOK/);
  assert.match(section, /Begin with a drawing, a draft, or one idea\. Make a book\./);
  assert.match(section, /href="photos-to-ebook\?locale=en"/);
  assert.match(read("parent-book.html").toString(), /No manuscript\? Start with a picture, one sentence or your voice/);
  assert.doesNotMatch(html, /Winnie|Lee/);
  for (const image of ["storybook-before-kiwi-v1.jpg", "storybook-after-kiwi-v1.jpg"]) {
    assert.match(section, new RegExp(image.replace(/\./g, "\\.")));
    const bytes = read(`assets/${image}`);
    assert.equal(bytes.subarray(0, 2).toString("hex"), "ffd8");
  }
});

test("Film choice uses a frame from the supplied Chang Kong film", () => {
  const html = read("index.html").toString();
  assert.match(html, /assets\/changkong-preview\.jpg/);
  assert.match(html, /https:\/\/www\.youtube\.com\/watch\?v=-ntFLezqfe8/);
  assert(read("assets/changkong-preview.jpg").length > 10_000);
});

test("Premiere shows only the creator's chosen visual", () => {
  const premiere = read("solo-premiere.html").toString();
  assert.match(premiere, /<img data-book-image alt="Story illustration" hidden \/>/);
  assert.match(premiere, /imageNode\.hidden = false/);
  assert.doesNotMatch(premiere, /data-book-image src="assets\//);
});
