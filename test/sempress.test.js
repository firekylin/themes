'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`sempress renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('sempress', page, { empty });
      assert.match(html, /class="sempress-footer"/);
      assert.match(html, /class="sempress-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('sempress renders legitimate attachments', async () => {
  const ctx = context('sempress', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/sempress'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Guard metadata and retain pagination', async()=>{
  const html=await render('sempress','index',{hostile:true});
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/<img src=x|javascript:invalid/);
  const search=await render('sempress','search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render('sempress','post',{protected:true}),/protectPassword/);
  const ctx=context('sempress','index');
  const [locked,open]=(await ctx.widget('Widget_Archive')).stack;
  locked.title='此内容被密码保护';
  locked.options.featuredImage='/private-image.webp';
  locked.summary='private fixture marker';
  open.options.featuredImage='/open-image.webp';
  const page=await new Eta({views:path.join(__dirname,'../packages','sempress'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(page,/\/open-image.webp/);
  assert.doesNotMatch(page,/private-image|private fixture marker/);
});


test('SemPress links native published entries with microformat labels', async () => {
  const html = await render('sempress','index');
  assert.match(html, /class="sempress-tile h-entry/);
  assert.match(html, /class="u-url" href="\/post\//);
  assert.match(html, /<h2 class="p-name">/);
  assert.match(html, /<p class="entry-dek p-summary">/);
});
