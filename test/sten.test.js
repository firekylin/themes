'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Sten renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('sten', page, { empty });
      assert.match(html, /class="sten-footer"/);
      assert.match(html, /class="sten-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Sten keeps the date ledger index and escapes metadata', async () => {
  const html = await render('sten', 'index', {
    hostile: true,
  });
  assert.match(html, /class="sten-row"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Sten preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('sten', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('sten', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('sten', 'post', { comments: false }), /id="comments"/);
});

test('Sten renders legitimate attachments', async () => {
  const ctx = context('sten', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/sten'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
