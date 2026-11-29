'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Heightwind renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('heightwind', page, { empty });
      assert.match(html, /class="heightwind-footer"/);
      assert.match(html, /class="heightwind-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Heightwind renders legitimate attachments', async () => {
  const ctx = context('heightwind', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/heightwind'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('heightwind','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('heightwind','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('heightwind','post',{protected:true}),/protectPassword/);
  const ctx=context('heightwind','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','heightwind'),varName:'firekylin'}).renderAsync('index',ctx);
  if ('heightwind' !== 'octothorpe') assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Limit heightwind lead to the first actual home route', async () => {
  const fallback=await render('heightwind','index');
  assert.match(fallback,/class="heightwind-editorial"/);
  for(const request of ['/?page=2','/author/writer','/cate/reading','/tag/reading']) {
    const html=await render('heightwind','index',{request,currentPage:request.includes('page=') ? 2 : 1});
    assert.doesNotMatch(html,/class="heightwind-editorial"/);
  }
});
