'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`pinto renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('pinto', page, { empty });
      assert.match(html, /class="pinto-footer"/);
      assert.match(html, /class="pinto-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('pinto renders legitimate attachments', async () => {
  const ctx = context('pinto', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/pinto'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('pinto','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('pinto','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('pinto','post',{protected:true}),/protectPassword/);
  const ctx=context('pinto','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','pinto'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('pinto keeps its portfolio-style intro on the first home page', async () => {
  assert.match(await render('pinto','index'), /class="pinto-intro"/);
  for (const request of ['/?page=2','/cate/notes','/tag/life','/author/writer']) {
    const html = await render('pinto','index',{request,currentPage:request.includes('page=') ? 2 : 1});
    assert.doesNotMatch(html, /class="pinto-intro"/);
  }
});
