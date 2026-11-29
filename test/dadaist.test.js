'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Dadaist renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('dadaist', page, { empty });
      assert.match(html, /class="dada-footer"/);
      assert.match(html, /class="dada-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Dadaist keeps the editorial feature index and escapes metadata', async () => {
  const html = await render('dadaist', 'index', {
    hostile: true,
  });
  assert.match(html, /class="dada-feature"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Dadaist preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('dadaist', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('dadaist', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('dadaist', 'post', { comments: false }), /id="comments"/);
});

test('Dadaist renders legitimate attachments', async () => {
  const ctx = context('dadaist', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/dadaist'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});
