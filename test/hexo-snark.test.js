'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Snark renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-snark', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Snark delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-snark', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-snark', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-snark', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-snark', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Snark exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/hexo-snark/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('hexo-snark', 'post'), /<span>Writer<\/span>/);
});

test('Snark' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('hexo-snark', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});
