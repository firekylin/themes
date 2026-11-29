'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`onia renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('onia', page, { empty });
      assert.match(html, /class="onia-footer"/);
      assert.match(html, /class="onia-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('onia renders legitimate attachments', async () => {
  const ctx = context('onia', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/onia'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('onia','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('onia','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('onia','post',{protected:true}),/protectPassword/);
  const ctx=context('onia','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','onia'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('onia keeps the home feature off archive routes', async () => {
  assert.match(await render('onia','index'), /class="onia-editorial"/);
  for (const request of ['/?page=2','/cate/notes','/tag/life','/author/writer']) {
    assert.doesNotMatch(await render('onia','index',{request,currentPage:request.includes('page=') ? 2 : 1}), /class="onia-editorial"/);
  }
});
