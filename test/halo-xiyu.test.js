'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('熹屿 Xiyu renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('halo-xiyu', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('熹屿 Xiyu delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('halo-xiyu', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('halo-xiyu', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('halo-xiyu', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('halo-xiyu', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('熹屿 Xiyu exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/halo-xiyu/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('halo-xiyu', 'post'), /<span>Writer<\/span>/);
});

test('熹屿 Xiyu' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('halo-xiyu', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});
