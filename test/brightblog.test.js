'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Brightblog renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('brightblog', page, { empty });
      assert.match(html, /class="bright-sidebar"/);
      assert.match(html, /class="bright-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Brightblog keeps the split-cover index and escapes metadata', async () => {
  const html = await render('brightblog', 'index', {
    hostile: true,
  });
  assert.match(html, /class="bright-card"/);
  assert.match(html, /href="\/cate\/notes"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Brightblog preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('brightblog', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('brightblog', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('brightblog', 'post', { comments: false }), /id="comments"/);
});

test('Brightblog renders legitimate attachments', async () => {
  const ctx = context('brightblog', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/brightblog'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Brightblog keeps the split layout for safe covers and skips covers and excerpts on locked rows', async () => {
  const ctx = context('brightblog', 'index');
  const rows = (await ctx.widget('Widget_Archive')).stack;
  rows[0].options.featuredImage = '/uploads/featured.jpg';
  rows[1].options.featuredImage = 'javascript:untrusted';
  rows[2].options = {featuredImage: '/uploads/hidden.jpg', postPasswordHash: 'test-only'};
  rows[2].summary = 'Private summary marker';
  const html = await new Eta({
    views: path.join(__dirname, '../packages/brightblog'), varName: 'firekylin'
  }).renderAsync('index', ctx);
  assert.match(html, /bright-card has-cover/);
  assert.match(html, /src="\/uploads\/featured.jpg"/);
  assert.match(html, /<summary aria-label="主导航"/);
  assert.doesNotMatch(html, /javascript:untrusted|hidden.jpg|Private summary marker/);
});

test('Brightblog keeps Firekylin-encoded category pathnames intact', async () => {
  const ctx = context('brightblog', 'index');
  (await ctx.widget('Widget_Archive')).stack[0].cate = [
    {name: '日记', pathname: '%E6%97%A5%E8%AE%B0'}
  ];
  const html = await new Eta({
    views: path.join(__dirname, '../packages/brightblog'), varName: 'firekylin'
  }).renderAsync('index', ctx);
  assert.match(html, /href="\/cate\/%E6%97%A5%E8%AE%B0"/);
  assert.doesNotMatch(html, /%25E6/);
});
