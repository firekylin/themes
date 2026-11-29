'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Nook renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('nook', page, { empty });
      assert.match(html, /class="nook-sidebar"/);
      assert.match(html, /class="nook-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Nook keeps the date and cover index and escapes metadata', async () => {
  const html = await render('nook', 'index', {
    hostile: true,
  });
  assert.match(html, /class="nook-entry"/);
  assert.match(html, /href="\/cate\/notes"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Nook preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('nook', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('nook', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('nook', 'post', { comments: false }), /id="comments"/);
});

test('Nook renders legitimate attachments', async () => {
  const ctx = context('nook', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/nook'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Nook keeps featured images for safe covers and skips covers and excerpts on locked rows', async () => {
  const ctx = context('nook', 'index');
  const rows = (await ctx.widget('Widget_Archive')).stack;
  rows[0].options.featuredImage = '/uploads/featured.jpg';
  rows[1].options.featuredImage = 'javascript:untrusted';
  rows[2].options = {featuredImage: '/uploads/hidden.jpg', postPasswordHash: 'test-only'};
  rows[2].summary = 'Private summary marker';
  const html = await new Eta({
    views: path.join(__dirname, '../packages/nook'), varName: 'firekylin'
  }).renderAsync('index', ctx);
  assert.match(html, /nook-entry/);
  assert.match(html, /src="\/uploads\/featured.jpg"/);
  assert.doesNotMatch(html, /javascript:untrusted|hidden.jpg|Private summary marker/);
});

