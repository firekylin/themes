'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`expound renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('expound', page, { empty });
      assert.match(html, /class="expound-footer"/);
      assert.match(html, /class="expound-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('expound renders legitimate attachments', async () => {
  const ctx = context('expound', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/expound'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('expound','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('expound','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('expound','post',{protected:true}),/protectPassword/);
  const ctx=context('expound','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','expound'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Article link decoration is not suppressed by the listing-card selector', async () => {
  const ctx = context('expound', 'post');
  (await ctx.widget('Widget_Archive')).stack[0].content = '<p>Another <a href="/archives">archive</a> link.</p>';
  const view = new Eta({ views: path.join(__dirname, '../packages/expound'), varName: 'firekylin' });
  const html = await view.renderAsync('post', ctx);
  assert.match(html, /<div class="prose"[^>]*>\s*<p>Another <a href="\/archives">archive<\/a>/);
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/expound/res/css/theme.css'), 'utf8');
  assert.match(css, /\.expound-article \.prose a\s*\{[^}]*text-decoration:\s*underline/);
  assert.doesNotMatch(css, /main article a\s*\{[^}]*text-decoration:\s*none/);
});
test('The lead and four follow-up cards appear once on the first home page only', async () => {
  const first = await render('expound','index');
  assert.match(first, /<section class="expound-feature"/);
  assert.equal((first.match(/href="\/post\/article-1\.html"/g)||[]).length,1);
  assert.equal((first.match(/class="expound-story"/g)||[]).length,6);
  assert.equal((first.match(/class="expound-read"/g)||[]).length,1);
  for (const [page, opts] of [['index',{request:'/?page=2',currentPage:2}],['index',{request:'/author/writer'}],['cate',{request:'/cate/notes'}],['tag',{request:'/tag/life'}],['search',{}]]) {
    assert.doesNotMatch(await render('expound',page,opts), /<section class="expound-feature"/);
  }
});
