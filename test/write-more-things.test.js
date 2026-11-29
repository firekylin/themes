'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`write-more-things renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('write-more-things', page, { empty });
      assert.match(html, /class="write-more-things-footer"/);
      assert.match(html, /class="write-more-things-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('write-more-things renders legitimate attachments', async () => {
  const ctx = context('write-more-things', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/write-more-things'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('write-more-things','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('write-more-things','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('write-more-things','post',{protected:true}),/protectPassword/);
  const ctx=context('write-more-things','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','write-more-things'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.doesNotMatch(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('write-more-things keeps the home feature off archive routes', async () => {
  assert.match(await render('write-more-things','index'), /class="write-more-things-intro"/);
  for (const request of ['/?page=2','/cate/notes','/tag/life','/author/writer']) {
    assert.doesNotMatch(await render('write-more-things','index',{request,currentPage:request.includes('page=') ? 2 : 1}), /class="write-more-things-intro"/);
  }
});

test('Write More Things detail metadata uses the adaptive muted color', () => {
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/write-more-things/res/css/theme.css'), 'utf8');
  assert.match(css, /\.write-more-things-heading p\{color:var\(--dim\)\}/);
});
