'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Geologist renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('geologist', page, { empty });
      assert.match(html, /class="geo-footer"/);
      assert.match(html, /class="geo-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Geologist keeps the field journal index and escapes metadata', async () => {
  const html = await render('geologist', 'index', {
    hostile: true,
  });
  assert.match(html, /class="geo-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Geologist preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('geologist', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('geologist', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('geologist', 'post', { comments: false }), /id="comments"/);
});

test('Geologist renders legitimate attachments', async () => {
  const ctx = context('geologist', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/geologist'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
