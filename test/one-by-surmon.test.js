'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`One-by-surmon renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('one-by-surmon', page, { empty });
      assert.match(html, /class="one-by-surmon-footer"/);
      assert.match(html, /class="one-by-surmon-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('One-by-surmon renders legitimate attachments', async () => {
  const ctx = context('one-by-surmon', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/one-by-surmon'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('one-by-surmon','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('one-by-surmon','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('one-by-surmon','post',{protected:true}),/protectPassword/);
  const ctx=context('one-by-surmon','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','one-by-surmon'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('Keep the native One template out of legacy directories',async () => {
  const html=await render('one-by-surmon','index');
  assert.doesNotMatch(html,/QQ群|fontdiao|dopt\(|<script src=/);
});
