'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {render, pages, context} = require('./port-fixture');
const {Eta} = require('eta');

const theme = 'zola-academic-paper';

for (const route of pages) {
  test(`Academic Paper renders ${route} with populated and empty Widgets`, async () => {
    for (const empty of [false, true]) {
      const html = await render(theme, route, {empty});
      assert.equal((html.match(/<main\b/g) || []).length, 1);
      assert.match(html, /Academic Paper/);
      assert.doesNotMatch(html, /undefined/);
    }
  });
}

test('Academic Paper keeps the upstream date/link list and native search pagination', async () => {
  const list = await render(theme, 'index', {kind:'cate'});
  assert.match(list, /<h1>随笔<\/h1>/);
  assert.match(list, /class="content-list"/);
  assert.match(list, /<time class="content-meta" datetime="2026-10-28">/);
  assert.match(list, /class="content-link" href="\/post\/article-1.html"/);
  const result = await render(theme, 'search', {request:'/search.html?keyword=a%26b'});
  assert.match(result, /keyword=a%26b&amp;page=2/);
  assert.match(result, /action="\/search.html" method="get"/);
});

test('Academic Paper delegates native gates and escapes listing titles and footer configuration', async () => {
  const home = await render(theme, 'index', {hostile:true, config:{footerText:'<em>Example</em>'}});
  assert.match(home, /&lt;img/);
  assert.match(home, /&lt;em&gt;Example/);
  assert.match(await render(theme, 'post', {protected:true}), /protectPassword/);
  assert.doesNotMatch(await render(theme, 'post', {comments:false}), /id="comments"/);
});

test('Academic Paper renders native attachment media', async () => {
  const ctx = context(theme, 'attachment');
  const archive = await ctx.widget('Widget_Archive');
  const eta = new Eta({views:path.join(__dirname, '../packages', theme), varName:'firekylin'});
  for (const [mime, tag] of [['image/png','img'], ['video/mp4','video'], ['audio/ogg','audio']]) {
    archive.sequence = 0;
    archive.stack[0].options = {attachment:{url:'/uploads/fixture', mime, name:'Sample file'}};
    const html = await eta.renderAsync('attachment', ctx);
    assert.match(html, new RegExp('<' + tag + ' src="/uploads/fixture"'));
    assert.match(html, /href="\/uploads\/fixture" download>Sample file/);
  }
});

test('resources use matching public slugs, safe URLs and the native protection flag', async () => {
  const config = {researchLinks:'article-1 | <Paper> | /paper.pdf\narticle-1 | No | javascript:bad()\narticle-2 | Wrong slug | /other.pdf'};
  const html = await render(theme,'post',{config});
  assert.match(html,/href="\/paper.pdf">&lt;Paper&gt;/);
  assert.doesNotMatch(html,/javascript:bad|\/other.pdf/);
  const ctx = context(theme,'post',{config});
  (await ctx.widget('Widget_Archive')).stack[0].password_protected = true;
  const eta = new Eta({views:path.join(__dirname,'../packages',theme),varName:'firekylin'});
  assert.doesNotMatch(await eta.renderAsync('post',ctx),/href="\/paper.pdf"/);
});
