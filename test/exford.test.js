'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Exford renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('exford', page, { empty });
      assert.match(html, /class="exford-footer"/);
      assert.match(html, /class="exford-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Exford keeps the white reading index and escapes metadata', async () => {
  const html = await render('exford', 'index', {
    hostile: true,
  });
  assert.match(html, /class="exford-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Exford preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('exford', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('exford', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('exford', 'post', { comments: false }), /id="comments"/);
});

test('Exford renders legitimate attachments', async () => {
  const ctx = context('exford', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/exford'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Exford shows a configurable homepage hero, not on pagination or article detail', async () => {
  const config = {
    heroImage:'/cover.jpg', heroTitle:'A gentle <test>', heroText:'Explore notes',
    heroCtaUrl:'/archives', heroCtaLabel:'Explore'
  };
  const html = await render('exford', 'index', {config});
  assert.match(html, /class="exford-hero"/);
  assert.match(html, /src="\/cover.jpg"/);
  assert.match(html, /A gentle &lt;test&gt;/);
  assert.match(html, /class="hero-cta" href="\/archives"/);
  assert.doesNotMatch(await render('exford','index',{config,currentPage:2}), /class="exford-hero"/);
  assert.doesNotMatch(await render('exford','post',{config}), /class="exford-hero"/);
  assert.doesNotMatch(await render('exford','index',{config:{heroTitle:'A',heroImage:'javascript:bad',heroCtaUrl:'//invalid.site',heroCtaLabel:'No'}}), /javascript:bad|invalid\.site/);
});

test('Exford does not show homepage hero when a filtered list uses the shared index', async () => {
  const config = {heroTitle:'Homepage only'};
  for (const [kind,request] of [['cate','/cate/notes'],['tag','/tag/life'],['author','/author/writer'],['search','/search.html?keyword=notes']]) {
    assert.doesNotMatch(await render('exford','index',{config,kind,request}), /class="exford-hero"/,kind);
  }
  assert.doesNotMatch(await render('exford','index',{config,kind:'author'}), /class="exford-hero"/);
  assert.match(await render('exford','index',{config,request:'/?ref=sample'}), /class="exford-hero"/);
});
