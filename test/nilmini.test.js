'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`nilmini renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('nilmini', page, { empty });
      assert.match(html, /class="nilmini-footer"/);
      assert.match(html, /class="nilmini-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('nilmini renders legitimate attachments', async () => {
  const ctx = context('nilmini', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/nilmini'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('nilmini','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('nilmini','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('nilmini','post',{protected:true}),/protectPassword/);
  const ctx=context('nilmini','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','nilmini'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Per-entry metadata stays next to the article and is omitted for locked rows', async () => {
  const ctx=context('nilmini','index');
  const [locked]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护'; locked.user.display_name='private author';
  const html=await new Eta({views:path.join(__dirname,'../packages/nilmini'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.equal((html.match(/class="nilmini-meta"/g)||[]).length,5);
  assert.match(html,/<p class="nilmini-intro">/);
  assert.doesNotMatch(html,/private author/);
});
