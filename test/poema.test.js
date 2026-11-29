'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Poema renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('poema', page, { empty });
      assert.match(html, /class="poema-footer"/);
      assert.match(html, /class="poema-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Poema keeps the poem journal index and escapes metadata', async () => {
  const html = await render('poema', 'index', {
    hostile: true,
  });
  assert.match(html, /class="poema-stanza"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Poema preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('poema', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('poema', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('poema', 'post', { comments: false }), /id="comments"/);
});

test('Poema renders legitimate attachments', async () => {
  const ctx = context('poema', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/poema'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Poema preserves line breaks across plain-text stanza excerpts', async () => {
  const ctx = context('poema','index');
  (await ctx.widget('Widget_Archive')).stack[0].summary = '<p>First<br/>Second</p><p>Last</p>';
  const html = await new Eta({
    views:path.join(__dirname,'../packages/poema'),varName:'firekylin'
  }).renderAsync('index',ctx);
  assert.match(html,/class="stanza-excerpt">First\nSecond\n\nLast<\/p>/);
});

test('Poema decodes excerpt entities once, then escapes visible text', async () => {
  const ctx = context('poema','index');
  (await ctx.widget('Widget_Archive')).stack[0].summary = '<p>Est&atilde;o &amp; n&atilde;o<br />&lt;poema&gt; &#x1F3F8;</p><p>&amp;lt; fim</p>';
  const html = await new Eta({
    views:path.join(__dirname,'../packages/poema'),varName:'firekylin'
  }).renderAsync('index',ctx);
  assert.match(html,/class="stanza-excerpt">Estão &amp; não\n&lt;poema&gt; 🏸\n\n&amp;lt; fim<\/p>/);
  assert.doesNotMatch(html,/Est&amp;atilde;o|<poema>/);
});
