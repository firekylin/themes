'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`namba renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('namba', page, { empty });
      assert.match(html, /class="namba-footer"/);
      assert.match(html, /class="namba-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('namba renders legitimate attachments', async () => {
  const ctx = context('namba', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/namba'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('namba','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('namba','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('namba','post',{protected:true}),/protectPassword/);
  const ctx=context('namba','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','namba'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Rail uses actual taxonomy links and displays a true date before each title',async()=>{
 const html=await render('namba','index');
 assert.match(html,/<div class="namba-index"><a href="\/tags">标签<\/a><a href="\/categories">分类<\/a>/);
 assert.match(html,/<time datetime="2026-10-28">2026-10-28<\/time><div class="entry-card"><h2>/);
});
