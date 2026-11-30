'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`birdfield renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('birdfield', page, { empty });
      assert.match(html, /class="birdfield-footer"/);
      assert.match(html, /class="birdfield-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('birdfield renders legitimate attachments', async () => {
  const ctx = context('birdfield', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/birdfield'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('birdfield','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('birdfield','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('birdfield','post',{protected:true}),/protectPassword/);
  const ctx=context('birdfield','index');
  const [locked,,,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','birdfield'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Front page switches on the round intro and exactly two native briefs',async()=>{
 const html=await render('birdfield','index');
 assert.match(html,/class="field-intro"/);
 assert.equal((html.match(/class="birdfield-tile field-brief"/g)||[]).length,2);
 for (const opts of [{currentPage:2},{request:'/author/writer'}]) assert.doesNotMatch(await render('birdfield','index',opts),/class="field-intro"|field-brief/);
});
test('Article link decoration is not suppressed by the listing-card selector', async () => {
  const ctx = context('birdfield', 'post');
  (await ctx.widget('Widget_Archive')).stack[0].content = '<p>Another <a href="/archives">archive</a> link.</p>';
  const view = new Eta({ views: path.join(__dirname, '../packages/birdfield'), varName: 'firekylin' });
  const html = await view.renderAsync('post', ctx);
  assert.match(html, /<div class="prose"[^>]*>\s*<p>Another <a href="\/archives">archive<\/a>/);
  const css = require('node:fs').readFileSync(path.join(__dirname, '../packages/birdfield/res/css/theme.css'), 'utf8');
  assert.match(css, /\.birdfield-article \.prose a\s*\{[^}]*text-decoration:\s*underline/);
  assert.match(css, /\.birdfield-article \.prose a:focus-visible\s*\{[^}]*outline:/);
  assert.doesNotMatch(css, /main article a\s*\{[^}]*text-decoration:\s*none/);
});
