'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Podbase renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('podbase', page, { empty });
      assert.match(html, /class="podbase-footer"/);
      assert.match(html, /class="podbase-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Podbase renders legitimate attachments', async () => {
  const ctx = context('podbase', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/podbase'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('podbase','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('podbase','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('podbase','post',{protected:true}),/protectPassword/);
  const ctx=context('podbase','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','podbase'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Native audio requires a legitimate URL and never appears in locked thread',async()=>{
 const ctx=context('podbase','post');
 const row=(await ctx.widget('Widget_Archive')).stack[0];
 row.fields={episodeAudio:'/sample.wav'};
 const eta=new Eta({views:path.join(__dirname,'../packages/podbase'),varName:'firekylin'});
 assert.match(await eta.renderAsync('post',ctx),/<audio class="episode-audio"[^>]+src="\/sample.wav"/);
 row.options.postPasswordHash='protected';
 assert.doesNotMatch(await eta.renderAsync('post',ctx),/sample.wav|episode-audio/);
});
