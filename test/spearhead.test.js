'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Spearhead renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('spearhead', page, { empty });
      assert.match(html, /class="spear-footer"/);
      assert.match(html, /class="spear-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Spearhead keeps the podcast index and escapes metadata', async () => {
  const html = await render('spearhead', 'index', {
    hostile: true,
  });
  assert.match(html, /class="spear-episode"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Spearhead preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('spearhead', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('spearhead', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('spearhead', 'post', { comments: false }), /id="comments"/);
});

test('Spearhead renders legitimate attachments', async () => {
  const ctx = context('spearhead', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/spearhead'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Spearhead renders configured, safe native audio only for unlocked episodes', async () => {
  const ctx=context('spearhead','index');
  const rows=(await ctx.widget('Widget_Archive')).stack;
  rows[0].options.fields={episodeAudio:'/uploads/episode.wav'};
  rows[1].options={fields:{episodeAudio:'/uploads/private.wav'},postPasswordHash:'test-only'};
  rows[2].options.fields={episodeAudio:'javascript:bad'};
  const html=await new Eta({views:path.join(__dirname,'../packages/spearhead'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(html,/<audio .*src="\/uploads\/episode.wav" controls preload="none"/);
  assert.doesNotMatch(html,/private.wav|javascript:bad/);
});
