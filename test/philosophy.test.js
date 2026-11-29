'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`philosophy renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('philosophy', page, { empty });
      assert.match(html, /class="philosophy-footer"/);
      assert.match(html, /class="philosophy-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('philosophy renders legitimate attachments', async () => {
  const ctx = context('philosophy', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/philosophy'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('philosophy','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('philosophy','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('philosophy','post',{protected:true}),/protectPassword/);
  const ctx=context('philosophy','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','philosophy'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('philosophy limits actual featured native entries to the first home route', async () => {
  assert.match(await render('philosophy','index'), /class="philosophy-mosaic"/);
  for (const request of ['/?page=2','/cate/notes','/tag/life','/author/writer']) {
    assert.doesNotMatch(await render('philosophy','index',{request,currentPage:request.includes('page=') ? 2 : 1}), /class="philosophy-mosaic"/);
  }
});

test('Philosophy gives the article byline and skip link contrast in its dark palette', () => {
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/philosophy/res/css/theme.css'), 'utf8');
  assert.match(css, /\.philosophy-heading p\{[^}]*color:var\(--dim\)/);
  assert.match(css, /\.skip\{[^}]*background:#191a1a;color:#ededeb/);
});
