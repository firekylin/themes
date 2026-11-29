'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`zuki renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('zuki', page, { empty });
      assert.match(html, /class="zuki-footer"/);
      assert.match(html, /class="zuki-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('zuki renders legitimate attachments', async () => {
  const ctx = context('zuki', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/zuki'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('zuki','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('zuki','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('zuki','post',{protected:true}),/protectPassword/);
  const ctx=context('zuki','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','zuki'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Puts the native public lead first on home, and not on filters or further pages', async () => {
 const ctx=context('zuki','index');
 const [locked]=(await ctx.widget('Widget_Archive')).stack;
 locked.options.postPasswordHash='fake-unit-marker';
 locked.title='此内容被密码保护';
 const page=await new Eta({views:path.join(__dirname,'../packages/zuki'),varName:'firekylin'}).renderAsync('index',ctx);
 assert.match(page,/<section class="zuki-grid"[^>]*>\s*<article class="zuki-tile story-lead">\s*<a href="\/post\/article-2.html"/);
 for (const opts of [{currentPage:2},{request:'/author/writer'}]) assert.doesNotMatch(await render('zuki','index',opts),/story-lead/);
 assert.doesNotMatch(await render('zuki','search'),/story-lead/);
});
