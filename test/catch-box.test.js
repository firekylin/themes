'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`catch-box renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('catch-box', page, { empty });
      assert.match(html, /class="catch-box-footer"/);
      assert.match(html, /class="catch-box-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('catch-box renders legitimate attachments', async () => {
  const ctx = context('catch-box', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/catch-box'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('catch-box','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('catch-box','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('catch-box','post',{protected:true}),/protectPassword/);
  const ctx=context('catch-box','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','catch-box'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Article link decoration is not suppressed by the listing-card selector', async () => {
  const ctx = context('catch-box', 'post');
  (await ctx.widget('Widget_Archive')).stack[0].content = '<p>Another <a href="/archives">archive</a> link.</p>';
  const view = new Eta({ views: path.join(__dirname, '../packages/catch-box'), varName: 'firekylin' });
  const html = await view.renderAsync('post', ctx);
  assert.match(html, /<div class="prose"[^>]*>\s*<p>Another <a href="\/archives">archive<\/a>/);
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/catch-box/res/css/theme.css'), 'utf8');
  assert.match(css, /\.catch-box-article \.prose a\s*\{[^}]*text-decoration:\s*underline/);
  assert.doesNotMatch(css, /main article a\s*\{[^}]*text-decoration:\s*none/);
});
