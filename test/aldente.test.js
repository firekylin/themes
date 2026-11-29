'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Al Dente renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('aldente', page, { empty });
      assert.match(html, /class="aldente-footer"/);
      assert.match(html, /class="aldente-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Al Dente keeps the white reading index and escapes metadata', async () => {
  const html = await render('aldente', 'index', {
    hostile: true,
  });
  assert.match(html, /class="recipe-tile"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Al Dente preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('aldente', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('aldente', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('aldente', 'post', { comments: false }), /id="comments"/);
});

test('Al Dente renders legitimate attachments', async () => {
  const ctx = context('aldente', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/aldente'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Al Dente uses category links and native RSS rather than email capture', async () => {
  const config = {categories:'Soup <day> | /cate/soups | /soup.jpg\nNo | //bad.test | /bad.jpg',subscribeText:'Every Monday'};
  const home = await render('aldente','index',{config});
  assert.match(home, /\/cate\/soups/);
  assert.match(home, /Soup &lt;day&gt;/);
  assert.match(home, /href="\/rss.xml"/);
  assert.doesNotMatch(home, /bad\.test|type="email"/);
  assert.doesNotMatch(await render('aldente','index',{config,kind:'author',request:'/author/writer'}), /recipe-spotlight|recipe-subscribe/);
});
