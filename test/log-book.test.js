'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Log-book renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('log-book', page, { empty });
      assert.match(html, /class="log-book-footer"/);
      assert.match(html, /class="log-book-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Log-book renders legitimate attachments', async () => {
  const ctx = context('log-book', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/log-book'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('log-book','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('log-book','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('log-book','post',{protected:true}),/protectPassword/);
  const ctx=context('log-book','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','log-book'),varName:'firekylin'}).renderAsync('index',ctx);
  if ('log-book' !== 'bright-light') assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Limit log-book feature to the first actual home route', async () => {
  const fallback=await render('log-book','index');
  assert.match(fallback,/class="log-book-editorial"/);
  for(const request of ['/?page=2','/author/writer','/cate/reading','/tag/reading']) {
    const html=await render('log-book','index',{request,currentPage:request.includes('page=') ? 2 : 1});
    assert.doesNotMatch(html,/class="log-book-editorial"/);
  }
});
