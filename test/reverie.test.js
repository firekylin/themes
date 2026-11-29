'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Reverie renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('reverie', page, { empty });
      assert.match(html, /class="reverie-footer"/);
      assert.match(html, /class="reverie-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Reverie keeps the color field journal and escapes metadata', async () => {
  const html = await render('reverie', 'index', {
    hostile: true,
  });
  assert.match(html, /class="reverie-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Reverie preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('reverie', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('reverie', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('reverie', 'post', { comments: false }), /id="comments"/);
});

test('Reverie renders legitimate attachments', async () => {
  const ctx = context('reverie', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/reverie'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Reverie applies known season palette names only', async () => {
  assert.match(await render('reverie','index',{config:{season:'winter'}}), /class="season-winter"/);
  assert.match(await render('reverie','index',{config:{season:'<mystery>'}}), /class="season-spring"/);
});
