'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Castcore renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('castcore', page, { empty });
      assert.match(html, /class="castcore-footer"/);
      assert.match(html, /class="castcore-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Castcore renders legitimate attachments', async () => {
  const ctx = context('castcore', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/castcore'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('castcore','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('castcore','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('castcore','post',{protected:true}),/protectPassword/);
  const ctx=context('castcore','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','castcore'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Only a genuine public audio source adds the native episode detail player',async()=>{
 const ctx=context('castcore','post');
 const row=(await ctx.widget('Widget_Archive')).stack[0];
 row.fields={episodeAudio:'/audio/public.wav'};
 const eta=new Eta({views:path.join(__dirname,'../packages/castcore'),varName:'firekylin'});
 assert.match(await eta.renderAsync('post',ctx),/<audio class="episode-audio"[^>]+src="\/audio\/public.wav"/);
 row.options.postPasswordHash='guarded';
 assert.doesNotMatch(await eta.renderAsync('post',ctx),/episode-audio|public\.wav/);
});
