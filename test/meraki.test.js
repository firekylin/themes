'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Meraki renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('meraki', page, { empty });
      assert.match(html, /class="meraki-footer"/);
      assert.match(html, /class="meraki-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Meraki keeps the travel index index and escapes metadata', async () => {
  const html = await render('meraki', 'index', {
    hostile: true,
  });
  assert.match(html, /class="meraki-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Meraki preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('meraki', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('meraki', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('meraki', 'post', { comments: false }), /id="comments"/);
});

test('Meraki renders legitimate attachments', async () => {
  const ctx = context('meraki', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/meraki'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Meraki’s first-home hero falls through a redacted listing row without exposing its retained media',async()=>{
 const ctx=context('meraki','index');
 const [locked,unlocked]=(await ctx.widget('Widget_Archive')).stack;
 locked.title='此内容被密码保护';
 locked.summary='private title marker';
 locked.options.featuredImage='/private-art.png';
 unlocked.options.featuredImage='/sunset.png';
 const html=await new Eta({views:path.join(__dirname,'../packages/meraki'),varName:'firekylin'}).renderAsync('index',ctx);
 assert.match(html,/class="meraki-cover has-image"/);assert.match(html,/src="\/sunset.png"/);
 assert.doesNotMatch(html,/private-art|private title marker/);
 assert.doesNotMatch(await render('meraki','index',{currentPage:2}),/class="meraki-cover/);
});
