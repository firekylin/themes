'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Dossier renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('dossier', page, { empty });
      assert.match(html, /class="dossier-footer"/);
      assert.match(html, /class="dossier-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Dossier keeps the dossier index index and escapes metadata', async () => {
  const html = await render('dossier', 'index', {
    hostile: true,
  });
  assert.match(html, /class="dossier-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Dossier preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('dossier', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('dossier', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('dossier', 'post', { comments: false }), /id="comments"/);
});

test('Dossier renders legitimate attachments', async () => {
  const ctx = context('dossier', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/dossier'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});

test('Dossier scopes its profile introduction and preserves safe avatar config',async()=>{
 const config={professionalTitle:'Chef & editor',profileText:'Samples <here>',profileImage:'/portrait.png'};
 const home=await render('dossier','index',{config});
 assert.match(home,/Chef &amp; editor/);
 assert.match(home,/Samples &lt;here&gt;/);
 assert.match(home,/src="\/portrait.png"/);
 assert.doesNotMatch(await render('dossier','index',{config,currentPage:2}),/class="dossier-profile"/);
});
