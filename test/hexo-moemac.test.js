'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('moeMac renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-moemac', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('moeMac delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-moemac', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-moemac', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-moemac', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-moemac', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('moeMac exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/hexo-moemac/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('hexo-moemac', 'post'), /<span>Writer<\/span>/);
});

test('moeMac' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('hexo-moemac', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});
