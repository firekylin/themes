'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {render, pages, context} = require('./port-fixture');
const {Eta} = require('eta');

const theme = 'astro-blogsmith';

for (const route of pages) {
  test(`Blogsmith renders ${route} with populated and empty Widgets`, async () => {
    for (const empty of [false, true]) {
      const html = await render(theme, route, {empty});
      assert.equal((html.match(/<main\b/g) || []).length, 1);
      assert.match(html, /Blogsmith/);
      assert.doesNotMatch(html, /undefined/);
    }
  });
}

test('Blogsmith keeps the upstream excerpt cards and native search pagination', async () => {
  const list = await render(theme, 'index', {kind:'cate'});
  assert.match(list, /<h2>随笔<\/h2>/);
  assert.match(list, /class="blogsmith-grid"/);
  assert.match(list, /<time class="card-date" datetime="2026-10-28">/);
  assert.match(list, /href="\/post\/article-1.html"/);
  const result = await render(theme, 'search', {request:'/search.html?keyword=a%26b'});
  assert.match(result, /keyword=a%26b&amp;page=2/);
  assert.match(result, /action="\/search.html" method="get"/);
});

test('Blogsmith delegates native gates and escapes listing titles and footer configuration', async () => {
  const home = await render(theme, 'index', {hostile:true, config:{footerText:'<em>Example</em>'}});
  assert.match(home, /&lt;img/);
  assert.match(home, /&lt;em&gt;Example/);
  assert.match(await render(theme, 'post', {protected:true}), /protectPassword/);
  assert.doesNotMatch(await render(theme, 'post', {comments:false}), /id="comments"/);
});

test('Blogsmith renders native attachment media', async () => {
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

test('Blogsmith decodes rendered summary HTML exactly once before escaping listing and search excerpts', async () => {
  const eta = new Eta({views:path.join(__dirname,'../packages',theme), varName:'firekylin'});
  for (const route of ['index','search']) {
    const ctx = context(theme, route, {request: route === 'index' ? '/' : '/search.html?keyword=tom'});
    const archive = await ctx.widget('Widget_Archive');
    archive.stack[0].summary = '<p>Tom &amp; Jerry &lt;b&gt; &#x1F3F8; &#39; &amp;lt; &nbsp;</p>';
    const html = await eta.renderAsync(route, ctx);
    assert.match(html, /Tom &amp; Jerry &lt;b&gt; 🏸 (?:&#39;|&#x27;|&#039;) &amp;lt; \u00a0/);
    assert.doesNotMatch(html, /Tom &amp;amp; Jerry|Tom &amp; Jerry <b>/);
  }
});

test('Blogsmith uses listing covers only when the post is not protected', async () => {
  const eta = new Eta({views:path.join(__dirname,'../packages',theme),varName:'firekylin'});
  for (const flag of ['', 'password_protected','hash','redacted-title']) {
    const ctx=context(theme,'index');
    const row=(await ctx.widget('Widget_Archive')).stack[0];
    row.featuredImage='/uploads/cover.png';
    if (flag === 'password_protected') row.password_protected=true;
    if (flag === 'hash') row.options={postPasswordHash:'fixture'};
    if (flag === 'redacted-title') row.title='此内容被密码保护';
    const html=await eta.renderAsync('index',ctx);
    if (flag) assert.doesNotMatch(html,/src="\/uploads\/cover.png"/);
    else assert.match(html,/src="\/uploads\/cover.png"/);
  }
});
