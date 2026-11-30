
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Compositio renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('pluxml-compositio', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Compositio delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('pluxml-compositio', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('pluxml-compositio', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('pluxml-compositio', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('pluxml-compositio', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Compositio exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/pluxml-compositio/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('pluxml-compositio', 'post'), /<span>Writer<\/span>/);
});
