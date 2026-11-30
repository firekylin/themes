'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('SaaS Editorial renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('halo-saas-editorial', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('SaaS Editorial delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('halo-saas-editorial', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('halo-saas-editorial', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('halo-saas-editorial', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('halo-saas-editorial', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('SaaS Editorial exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/halo-saas-editorial/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText']);
  assert.match(await render('halo-saas-editorial', 'post'), /<span>Writer<\/span>/);
});

test('SaaS Editorial' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('halo-saas-editorial', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});
