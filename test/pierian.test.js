'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Pierian renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('pierian', page, { empty });
      assert.match(html, /class="pierian-footer"/);
      assert.match(html, /class="pierian-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Pierian keeps the editorial column and escapes metadata', async () => {
  const html = await render('pierian', 'index', {
    hostile: true,
  });
  assert.match(html, /class="pierian-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Pierian preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('pierian', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('pierian', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('pierian', 'post', { comments: false }), /id="comments"/);
});

test('Pierian renders legitimate attachments', async () => {
  const ctx = context('pierian', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/pierian'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Pierian safely renders configurable profile text and image',async()=>{
 const html=await render('pierian','index',{config:{profileText:'About <author>',profileImage:'/uploads/profile.jpg'}});
 assert.match(html,/About &lt;author&gt;/);
 assert.match(html,/src="\/uploads\/profile.jpg"/);
 assert.doesNotMatch(await render('pierian','index',{config:{profileImage:'javascript:bad'}}),/javascript:bad/);
});
