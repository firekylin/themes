'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Webman-modern renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('webman-modern', page, { empty });
      assert.match(html, /class="webman-modern-footer"/);
      assert.match(html, /class="webman-modern-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Webman-modern renders legitimate attachments', async () => {
  const ctx = context('webman-modern', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/webman-modern'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('webman-modern','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('webman-modern','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('webman-modern','post',{protected:true}),/protectPassword/);
  const ctx=context('webman-modern','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','webman-modern'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Limit webman-modern feature to the first actual home route', async () => {
  for (const request of ['/', '/?page=2','/author/writer','/cate/reading','/tag/reading']) {
    const ctx=context('webman-modern','index',{request,currentPage:request.includes('page=') ? 2 : 1});
    const archive=await ctx.widget('Widget_Archive');
    archive.stack[0].options.featuredImage='/cover.webp';
    const eta=new Eta({views:path.join(__dirname,'../packages','webman-modern'),varName:'firekylin'});
    const html=await eta.renderAsync('index',ctx);
    const expectation=/class="webman-modern-editorial"/;
    if (request==='/') assert.match(html,expectation);
    else assert.doesNotMatch(html,expectation);
  }
});
