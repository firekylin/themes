'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`LowFi renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('lowfi', page, { empty });
      assert.match(html, /class="lowfi-footer"/);
      assert.match(html, /class="lowfi-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('LowFi keeps the analogue diary index and escapes metadata', async () => {
  const html = await render('lowfi', 'index', {
    hostile: true,
  });
  assert.match(html, /class="lowfi-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('LowFi preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('lowfi', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('lowfi', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('lowfi', 'post', { comments: false }), /id="comments"/);
});

test('LowFi renders legitimate attachments', async () => {
  const ctx = context('lowfi', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/lowfi'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('LowFi preserves line breaks across plain-text stanza excerpts', async () => {
  const ctx = context('lowfi','index');
  (await ctx.widget('Widget_Archive')).stack[0].summary = '<p>First<br/>Second</p><p>Last</p>';
  const html = await new Eta({
    views:path.join(__dirname,'../packages/lowfi'),varName:'firekylin'
  }).renderAsync('index',ctx);
  assert.match(html,/class="lowfi-note">First\nSecond\n\nLast<\/p>/);
});
test('LowFi decodes excerpt entities once, then escapes visible text', async () => {
  const ctx = context('lowfi','index');
  (await ctx.widget('Widget_Archive')).stack[0].summary = '<p>Est&atilde;o &amp; n&atilde;o<br />&lt;lowfi&gt; &#x1F3F8;</p><p>&amp;lt; fim</p>';
  const html = await new Eta({
    views:path.join(__dirname,'../packages/lowfi'),varName:'firekylin'
  }).renderAsync('index',ctx);
  assert.match(html,/class="lowfi-note">Estão &amp; não\n&lt;lowfi&gt; 🏸\n\n&amp;lt; fim<\/p>/);
  assert.doesNotMatch(html,/Est&amp;atilde;o|<lowfi>/);
});
