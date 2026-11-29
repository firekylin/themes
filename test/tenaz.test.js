'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Tenaz renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('tenaz', page, { empty });
      assert.match(html, /class="tenaz-footer"/);
      assert.match(html, /class="tenaz-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Tenaz keeps the date and cover index and escapes metadata', async () => {
  const html = await render('tenaz', 'index', {
    hostile: true,
  });
  assert.match(html, /class="tenaz-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Tenaz preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('tenaz', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('tenaz', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('tenaz', 'post', { comments: false }), /id="comments"/);
});

test('Tenaz renders legitimate attachments', async () => {
  const ctx = context('tenaz', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/tenaz'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Tenaz keeps featured images for safe covers and skips covers and excerpts on locked rows', async () => {
  const ctx = context('tenaz', 'index');
  const rows = (await ctx.widget('Widget_Archive')).stack;
  rows[0].options.featuredImage = '/uploads/featured.jpg';
  rows[1].options.featuredImage = 'javascript:untrusted';
  rows[2].options = {featuredImage: '/uploads/hidden.jpg', postPasswordHash: 'test-only'};
  rows[2].summary = 'Private summary marker';
  const html = await new Eta({
    views: path.join(__dirname, '../packages/tenaz'), varName: 'firekylin'
  }).renderAsync('index', ctx);
  assert.match(html, /tenaz-entry/);
  assert.match(html, /src="\/uploads\/featured.jpg"/);
  assert.doesNotMatch(html, /javascript:untrusted|hidden.jpg|Private summary marker/);
});


test('Tenaz uses the lead grid only for page one of the unfiltered home',async()=>{
  assert.match(await render('tenaz','index'),/tenaz-entry tenaz-lead/);
  for(const detection of [{currentPage:2},{kind:'author',request:'/author/writer'},{kind:'tag',request:'/tag/news'}]){
    assert.doesNotMatch(await render('tenaz','index',detection),/tenaz-entry tenaz-lead/);
  }
});

test('Tenaz does not expose media from a natively redacted row even if its options retain the cover',async()=>{
  const ctx=context('tenaz','index');
  const row=(await ctx.widget('Widget_Archive')).stack[0];
  row.title='此内容被密码保护';
  row.options.featuredImage='/uploads/private-marker.png';
  row.summary='private summary marker';
  const html=await new Eta({views:path.join(__dirname,'../packages/tenaz'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.doesNotMatch(html,/private-marker|private summary marker/);
  assert.match(html,/此内容被密码保护/);
});
