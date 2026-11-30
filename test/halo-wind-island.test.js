
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Wind Island renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('halo-wind-island', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Wind Island delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('halo-wind-island', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('halo-wind-island', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('halo-wind-island', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('halo-wind-island', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Wind Island exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/halo-wind-island/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('halo-wind-island', 'post'), /<span>Writer<\/span>/);
});
