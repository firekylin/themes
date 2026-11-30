
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Kui Niu renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('halo-kui-niu', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Kui Niu delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('halo-kui-niu', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('halo-kui-niu', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('halo-kui-niu', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('halo-kui-niu', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Kui Niu exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/halo-kui-niu/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('halo-kui-niu', 'post'), /<span>Writer<\/span>/);
});
