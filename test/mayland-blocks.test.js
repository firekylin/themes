'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Mayland Blocks renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('mayland-blocks', page, { empty });
      assert.match(html, /class="mayland-footer"/);
      assert.match(html, /class="mayland-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Mayland Blocks keeps the masonry grid index and escapes metadata', async () => {
  const html = await render('mayland-blocks', 'index', {
    hostile: true,
  });
  assert.match(html, /class="mayland-tile"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Mayland Blocks preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('mayland-blocks', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('mayland-blocks', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('mayland-blocks', 'post', { comments: false }), /id="comments"/);
});

test('Mayland Blocks renders legitimate attachments', async () => {
  const ctx = context('mayland-blocks', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/mayland-blocks'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
