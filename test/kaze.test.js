'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Kaze renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('kaze', page, { empty });
      assert.match(html, /class="kaze-footer"/);
      assert.match(html, /class="kaze-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Kaze keeps the architecture journal and escapes metadata', async () => {
  const html = await render('kaze', 'index', {
    hostile: true,
  });
  assert.match(html, /class="kaze-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Kaze preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('kaze', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('kaze', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('kaze', 'post', { comments: false }), /id="comments"/);
});

test('Kaze renders legitimate attachments', async () => {
  const ctx = context('kaze', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/kaze'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
