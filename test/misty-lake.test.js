'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`misty-lake renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('misty-lake', page, { empty });
      assert.match(html, /class="misty-lake-footer"/);
      assert.match(html, /class="misty-lake-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('misty-lake renders legitimate attachments', async () => {
  const ctx = context('misty-lake', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/misty-lake'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('misty-lake','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('misty-lake','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('misty-lake','post',{protected:true}),/protectPassword/);
  const ctx=context('misty-lake','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','misty-lake'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Article link decoration is not suppressed by the listing-card selector', async () => {
  const ctx = context('misty-lake', 'post');
  (await ctx.widget('Widget_Archive')).stack[0].content = '<p>Another <a href="/archives">archive</a> link.</p>';
  const view = new Eta({ views: path.join(__dirname, '../packages/misty-lake'), varName: 'firekylin' });
  const html = await view.renderAsync('post', ctx);
  assert.match(html, /<div class="prose"[^>]*>\s*<p>Another <a href="\/archives">archive<\/a>/);
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/misty-lake/res/css/theme.css'), 'utf8');
  assert.match(css, /\.misty-lake-article \.prose a\s*\{[^}]*text-decoration:\s*underline/);
  assert.doesNotMatch(css, /main article a\s*\{[^}]*text-decoration:\s*none/);
});
test('Panorama is optional, decorative and accepts valid URLs only; search is in the rail', async () => {
  const page = await render('misty-lake','index',{config:{panoramaImage:'/scenes/dawn.webp'}});
  assert.match(page, /class="misty-lake-panorama" aria-hidden="true"><img src="\/scenes\/dawn.webp" alt="">/);
  assert.match(page, /class="misty-lake-rail"[^>]*>\s*<form action="\/search.html"/);
  for (const url of ['//external.test/x','javascript:blocked']) {
    const invalid = await render('misty-lake','index',{config:{panoramaImage:url}});
    assert.match(invalid, /class="misty-lake-panorama" aria-hidden="true"><\/div>/);
    assert(!invalid.includes(url));
  }
});
