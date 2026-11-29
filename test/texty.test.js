'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Texty renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('texty', page, { empty });
      assert.match(html, /class="texty-footer"/);
      assert.match(html, /class="texty-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Texty keeps the excerpt-first feed index and escapes metadata', async () => {
  const html = await render('texty', 'index', {
    hostile: true,
  });
  assert.match(html, /class="texty-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Texty preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('texty', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('texty', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('texty', 'post', { comments: false }), /id="comments"/);
});

test('Texty renders legitimate attachments', async () => {
  const ctx = context('texty', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/texty'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Texty makes headings accessible without showing them above summaries and holds back cover artwork', async () => {
  const ctx=context('texty','index');
  (await ctx.widget('Widget_Archive')).stack[0].options.featuredImage='/demo.jpg';
  const html=await new Eta({views:path.join(__dirname,'../packages/texty'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(html,/body class="texty-inverse"/);
  assert.match(html,/<h2 class="visually-hidden">/);
  assert.match(html,/aria-label="阅读全文：/);
  assert.doesNotMatch(html,/demo\.jpg/);
  assert.doesNotMatch(await render('texty','index',{kind:'author',request:'/author/writer'}),/body class="texty-inverse"/);
});

test('Texty decodes entities once and still emits escaped visible excerpts', async () => {
  const ctx=context('texty','index');
  (await ctx.widget('Widget_Archive')).stack[0].summary='<p>It is caf&eacute; &amp; tea &#x1F3F8; &lt;note&gt; and &amp;lt;.</p>';
  const html=await new Eta({views:path.join(__dirname,'../packages/texty'),varName:'firekylin'}).renderAsync('index',ctx);
  assert.match(html,/It is café &amp; tea 🏸 &lt;note&gt; and &amp;lt;\./);
  assert.doesNotMatch(html,/caf&amp;eacute;|<note>/);
});
