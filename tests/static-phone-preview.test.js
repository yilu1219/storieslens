const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('static phone preview never sends an artwork image to an API', async () => {
  let calls = 0;
  const window = { StoriesLensStaticPreview: true };
  const source = fs.readFileSync(path.join(__dirname, '..', 'artwork-upload-safety.js'), 'utf8');
  vm.runInNewContext(source, { window, fetch: () => { calls += 1; throw new Error('network called'); } });
  await assert.rejects(window.StoriesLensArtworkSafety.reviewSanitizedArtwork('data:image/png;base64,dGVzdA=='), { reasonCode: 'review_unavailable' });
  await assert.rejects(window.StoriesLensArtworkSafety.convertHeicOnServer({ name: 'drawing.heic' }), /heic_server_conversion_unavailable/);
  assert.equal(calls, 0);
});
