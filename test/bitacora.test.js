'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Bitácora renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('bitacora', page, { empty });
      assert.match(html, /class="journal-sidebar"/);
      assert.match(html, /class="journal-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Bitácora keeps the date and cover index and escapes metadata', async () => {
  const html = await render('bitacora', 'index', {
    hostile: true,
  });
  assert.match(html, /class="journal-entry"/);
  assert.match(html, /href="\/cate\/notes"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Bitácora preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('bitacora', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('bitacora', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('bitacora', 'post', { comments: false }), /id="comments"/);
});

test('Bitácora renders legitimate attachments', async () => {
  const ctx = context('bitacora', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/bitacora'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Bitácora keeps featured images for safe covers and skips covers and excerpts on locked rows', async () => {
  const ctx = context('bitacora', 'index');
  const rows = (await ctx.widget('Widget_Archive')).stack;
  rows[0].options.featuredImage = '/uploads/featured.jpg';
  rows[1].options.featuredImage = 'javascript:untrusted';
  rows[2].options = {featuredImage: '/uploads/hidden.jpg', postPasswordHash: 'test-only'};
  rows[2].summary = 'Private summary marker';
  const html = await new Eta({
    views: path.join(__dirname, '../packages/bitacora'), varName: 'firekylin'
  }).renderAsync('index', ctx);
  assert.match(html, /journal-entry/);
  assert.match(html, /src="\/uploads\/featured.jpg"/);
  assert.doesNotMatch(html, /javascript:untrusted|hidden.jpg|Private summary marker/);
});

test('Bitácora includes the centred masthead and escapes a configured subtitle', async () => {
  const html = await render('bitacora', 'index', {config:{headerSubtitle:'Daily <notes>'}});
  assert.match(html, /class="journal-masthead"/);
  assert.match(html, /class="site-subtitle">Daily &lt;notes&gt;/);
});
