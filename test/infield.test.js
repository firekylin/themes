'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Infield renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('infield', page, { empty });
      assert.match(html, /class="infield-footer"/);
      assert.match(html, /class="infield-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Infield keeps the sports feed index and escapes metadata', async () => {
  const html = await render('infield', 'index', {
    hostile: true,
  });
  assert.match(html, /class="infield-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Infield preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('infield', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('infield', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('infield', 'post', { comments: false }), /id="comments"/);
});

test('Infield renders legitimate attachments', async () => {
  const ctx = context('infield', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/infield'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Infield features only public, unlocked rows and never their retained options',async()=>{
 const ctx=context('infield','index');
 const row=(await ctx.widget('Widget_Archive')).stack[0];
 row.title='此内容被密码保护';row.options.featuredImage='/cover-from-locked-row.jpg';
 const html=await new Eta({views:path.join(__dirname,'../packages/infield'),varName:'firekylin'}).renderAsync('index',ctx);
 assert.match(html,/infield-grid count-3/);assert.doesNotMatch(html,/cover-from-locked-row/);
 assert.doesNotMatch(await render('infield','index',{kind:'tag',request:'/tag/news'}),/class="infield-features"/);
});
