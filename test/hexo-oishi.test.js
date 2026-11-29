
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Oishi renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-oishi', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Oishi delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-oishi', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-oishi', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-oishi', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-oishi', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});

test('Oishi decodes a text excerpt once before escaping and truncating', async () => {
  const {Eta} = require('eta');
  const {context} = require('./port-fixture');
  const path = require('node:path');
  const fixture = context('hexo-oishi', 'index');
  const row = (await fixture.widget('Widget_Archive')).stack[0];
  row.summary = '<p>Tom &amp; Jerry &#x1F3F8; &amp;amp; &lt;strong&gt;literal&lt;/strong&gt; &#39;&#65; &amp;unknown;</p>';
  const eta = new Eta({views:path.join(__dirname,'..','packages','hexo-oishi'),varName:'firekylin'});
  const html = await eta.renderAsync('index', fixture);
  assert.match(html, /Tom &amp; Jerry 🏸 &amp;amp; &lt;strong&gt;literal&lt;\/strong&gt; (?:&#39;|&#039;|&#x27;|')A &amp;unknown;/);
  assert.doesNotMatch(html, /<strong>literal<\/strong>/);
});
