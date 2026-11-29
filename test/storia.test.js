'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Storia renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('storia', page, { empty });
      assert.match(html, /class="storia-footer"/);
      assert.match(html, /class="storia-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Storia keeps the story collage index and escapes metadata', async () => {
  const html = await render('storia', 'index', {
    hostile: true,
  });
  assert.match(html, /class="storia-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Storia preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('storia', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('storia', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('storia', 'post', { comments: false }), /id="comments"/);
});

test('Storia renders legitimate attachments', async () => {
  const ctx = context('storia', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/storia'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Storia uses native editor gallery fields but not for a locked listing row',async()=>{
 const ctx=context('storia','index');
 const row=(await ctx.widget('Widget_Archive')).stack[0];
 row.options={featuredImage:'/cover.jpg',fields:{galleryImage2:'/extra.jpg',galleryImage3:'javascript:bad',volumeLabel:'Vol. 2'}};
 const eta=new Eta({views:path.join(__dirname,'../packages/storia'),varName:'firekylin'});
 const html=await eta.renderAsync('index',ctx);
 assert.match(html,/count-2/);assert.match(html,/src="\/extra.jpg"/);assert.match(html,/Vol\. 2/);assert.doesNotMatch(html,/javascript:bad/);
 row.title='此内容被密码保护';
 const locked=await eta.renderAsync('index',ctx);
 assert.doesNotMatch(locked,/cover.jpg|extra.jpg|Vol\. 2/);
});
