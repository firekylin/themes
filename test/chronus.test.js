'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`chronus renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('chronus', page, { empty });
      assert.match(html, /class="chronus-footer"/);
      assert.match(html, /class="chronus-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('chronus renders legitimate attachments', async () => {
  const ctx = context('chronus', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/chronus'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('chronus','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('chronus','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('chronus','post',{protected:true}),/protectPassword/);
  const ctx=context('chronus','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','chronus'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('Lead and four compact features appear only on the home first page; no story is duplicated', async()=> {
  const first=await render('chronus','index');
  assert.match(first,/class="chronus-feature"/);
  const lead=first.split('class="chronus-lead"')[1].split('class="chronus-minis"')[0];
  const minis=first.split('class="chronus-minis"')[1].split('class="chronus-list"')[0];
  assert.equal((lead.match(/class="chronus-story"/g)||[]).length,1);
  assert.equal((minis.match(/class="chronus-story"/g)||[]).length,4);
  for(let i=1;i<=6;i++) assert.equal((first.match(new RegExp('/post/article-'+i+'.html','g'))||[]).length,1);
  for (const opts of [{currentPage:2},{request:'/author/writer'},{empty:true}]) assert.doesNotMatch(await render('chronus','index',opts),/class="chronus-feature"/);
  assert.doesNotMatch(await render('chronus','cate'),/class="chronus-feature"/);
});
