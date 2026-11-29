'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Thewhite renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('thewhite', page, { empty });
      assert.match(html, /class="thewhite-footer"/);
      assert.match(html, /class="thewhite-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Thewhite renders legitimate attachments', async () => {
  const ctx = context('thewhite', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/thewhite'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('thewhite','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('thewhite','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('thewhite','post',{protected:true}),/protectPassword/);
  const ctx=context('thewhite','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','thewhite'),varName:'firekylin'}).renderAsync('index',ctx);
  if ('thewhite' !== 'foxhound' && 'thewhite' !== 'thewhite') assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});

test('TheWhite uses a constrained language and preserves RTL direction', async () => {
  assert.match(await render('thewhite','index'),/<html lang="fa" dir="rtl">/);
  const hebrew=await render('thewhite','index',{config:{rtlLocale:'he'}});
  assert.match(hebrew,/<html lang="he" dir="rtl">/);
  const fallback=await render('thewhite','index',{config:{rtlLocale:'invalid'}});
  assert.match(fallback,/<html lang="fa" dir="rtl">/);
});
