'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Bibliophile renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('bibliophile', page, { empty });
      assert.match(html, /class="book-header"/);
      assert.match(html, /class="book-reading"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Bibliophile keeps the title-and-category index and escapes metadata', async () => {
  const html = await render('bibliophile', 'index', {
    hostile: true,
    config: { logoUrl: 'javascript:invalid', authorName: 'Ada < Editor' },
  });
  assert.match(html, /class="book-entry"/);
  assert.match(html, /href="\/cate\/notes"/);
  assert.match(html, /&lt;img/);
  assert.match(html, /Ada &lt; Editor/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid|quiet place for words/);
});

test('Bibliophile preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('bibliophile', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('bibliophile', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('bibliophile', 'post', { comments: false }), /id="comments"/);
});

test('Bibliophile renders legitimate attachments', async () => {
  const ctx = context('bibliophile', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/bibliophile'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
