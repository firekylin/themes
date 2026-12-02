const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-mint';
for (const route of pages) {
  test(route + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-mint/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('uses the Mint date-first index and native links', async () => {
  const html = await render(theme,'index',{hostile:true});
  assert.match(html,/class="site-nav"/);
  assert.match(html,/class="post-list mint-feed"/);
  assert.match(html,/href="\/post\/article-1.html"/);
  assert.match(html,/<time datetime="[^"]+">[^<]+<\/time>\s*<div class="entry-heading"/);
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/entry-excerpt|<img\b/);
  assert.doesNotMatch(html,/javascript:alert|class="post-item-cover"/);
});
test('keeps the native unlock form without contextual metadata', async () => {
  const html = await render(theme,'post',{protected:true});
  assert.match(html,/name="protectPassword"/);
  assert.doesNotMatch(html,/class="category"|id="comments"/);
});
