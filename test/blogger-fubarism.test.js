'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Fubarism renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('blogger-fubarism', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Fubarism delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('blogger-fubarism', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('blogger-fubarism', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('blogger-fubarism', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('blogger-fubarism', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Fubarism exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/blogger-fubarism/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('blogger-fubarism', 'post'), /<span>Writer<\/span>/);
});

test('Fubarism' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('blogger-fubarism', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});
