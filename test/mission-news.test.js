'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`mission-news renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('mission-news', page, { empty });
      assert.match(html, /class="mission-news-footer"/);
      assert.match(html, /class="mission-news-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('mission-news renders legitimate attachments', async () => {
  const ctx = context('mission-news', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/mission-news'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('mission-news','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('mission-news','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('mission-news','post',{protected:true}),/protectPassword/);
  const ctx=context('mission-news','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','mission-news'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Only the front page uses the broadsheet, with each story once', async () => {
  const first = await render('mission-news', 'index');
  assert.match(first, /news-edition broadsheet/);
  assert.match(first, /class="news-left"/);
  assert.match(first, /class="news-right"/);
  for (let i = 1; i <= 6; i++) assert.equal((first.match(new RegExp('/post/article-' + i + '.html', 'g')) || []).length, 1);
  assert.doesNotMatch(await render('mission-news', 'index', {currentPage:2}), /news-edition broadsheet/);
  assert.doesNotMatch(await render('mission-news', 'cate'), /news-edition broadsheet/);
  assert.doesNotMatch(await render('mission-news', 'index', {request:'/author/writer'}), /news-edition broadsheet/);
});
