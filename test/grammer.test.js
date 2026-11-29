'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`grammer renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('grammer', page, { empty });
      assert.match(html, /class="grammer-footer"/);
      assert.match(html, /class="grammer-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('grammer renders legitimate attachments', async () => {
  const ctx = context('grammer', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/grammer'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('grammer','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('grammer','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('grammer','post',{protected:true}),/protectPassword/);
  const ctx=context('grammer','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','grammer'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Grammer layers covered titles and keeps code text dark on light panels', () => {
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/grammer/res/css/theme.css'), 'utf8');
  assert.match(css, /\.grammer-tile\.has-cover h2\{position:absolute;z-index:1\}/);
  assert.match(css, /\.grammer-article \.prose pre\{color:#202124\}/);
});
