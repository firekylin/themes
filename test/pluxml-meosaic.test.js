
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Meosaic renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('pluxml-meosaic', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Meosaic delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('pluxml-meosaic', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('pluxml-meosaic', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('pluxml-meosaic', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('pluxml-meosaic', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Meosaic exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/pluxml-meosaic/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('pluxml-meosaic', 'post'), /<span>Writer<\/span>/);
});
