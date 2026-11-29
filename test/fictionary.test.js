'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Fictionary renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('fictionary', page, { empty });
      assert.match(html, /class="fiction-header"/);
      assert.match(html, /class="fiction-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Fictionary keeps the title-and-date index and escapes metadata', async () => {
  const html = await render('fictionary', 'index', {
    hostile: true,
  });
  assert.match(html, /class="fiction-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid|quiet place for words/);
});

test('Fictionary preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('fictionary', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('fictionary', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('fictionary', 'post', { comments: false }), /id="comments"/);
});

test('Fictionary renders legitimate attachments', async () => {
  const ctx = context('fictionary', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/fictionary'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Fictionary restores the magazine cover only at home and uses native post rows', async () => {
  const config = {homeIntro:'I keep <writing>',logoUrl:'javascript:bad'};
  const html = await render('fictionary', 'index', {config});
  assert.match(html, /class="fiction-intro">I keep &lt;writing&gt;/);
  assert.equal((html.match(/class="fiction-entry fiction-feature"/g) || []).length, 3);
  assert.doesNotMatch(html, /javascript:bad/);
  for (const [page,data] of [['index',{currentPage:2}],['cate',{}],['post',{}]]) {
    assert.doesNotMatch(await render('fictionary',page,{...data,config}), /fiction-intro|fiction-entry fiction-feature/);
  }
});

test('Fictionary leaves shared index fallbacks narrow for the filtered archives', async () => {
  for (const [kind,request] of [['cate','/cate/notes'],['tag','/tag/life'],['author','/author/writer'],['search','/search.html?keyword=notes']]) {
    assert.doesNotMatch(await render('fictionary','index',{config:{homeIntro:'A'},kind,request}), /fiction-intro|fiction-home/,kind);
  }
});
