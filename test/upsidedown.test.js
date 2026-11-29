'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Upsidedown renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('upsidedown', page, { empty });
      assert.match(html, /class="upsidedown-footer"/);
      assert.match(html, /class="upsidedown-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Upsidedown renders legitimate attachments', async () => {
  const ctx = context('upsidedown', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/upsidedown'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('upsidedown','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('upsidedown','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('upsidedown','post',{protected:true}),/protectPassword/);
  const ctx=context('upsidedown','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','upsidedown'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/class="upsidedown-row"/);
  assert.doesNotMatch(page,/open-image/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});
