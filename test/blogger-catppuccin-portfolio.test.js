'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Catppuccin Portfolio renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('blogger-catppuccin-portfolio', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Catppuccin Portfolio delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('blogger-catppuccin-portfolio', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('blogger-catppuccin-portfolio', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('blogger-catppuccin-portfolio', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('blogger-catppuccin-portfolio', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test('Catppuccin Portfolio exposes only the rendered footer setting and keeps article authors', async () => {
  const manifest = require('../packages/blogger-catppuccin-portfolio/package.json');
  assert.deepEqual(manifest.configElements.map(field => field.name), ['footerText','profileBio']);
  assert.match(await render('blogger-catppuccin-portfolio', 'post'), /<span>Writer<\/span>/);
});

test('Catppuccin Portfolio' + ' escapes untrusted headings and taxonomy names', async () => {
  const html = await render('blogger-catppuccin-portfolio', 'index', {hostile:true});
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});

test('Catppuccin Portfolio uses the optional profile bio as plain text', async () => {
  const html = await render('blogger-catppuccin-portfolio', 'index', {config:{profileBio:'<b>Personal bio</b>'}});
  assert.match(html, /&lt;b&gt;Personal bio&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<b>Personal bio<\/b>/);
});
