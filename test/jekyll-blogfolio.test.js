const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-blogfolio';
for (const route of pages) {
  test(route + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-blogfolio/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('uses the BlogFolio welcome and boxed posts and native links', async () => {
  const html = await render(theme,'index',{hostile:true});
  assert.match(html,/class="site-nav"/);
  assert.match(html,/class="welcome"/);
  assert.doesNotMatch(html,/<img\b/);
  assert.match(html,/class="post-list blogfolio-feed"/);
  assert.match(html,/href="\/post\/article-1.html"/);
  assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/javascript:alert|class="post-item-cover"/);
});
test('keeps the native unlock form without contextual metadata', async () => {
  const html = await render(theme,'post',{protected:true});
  assert.match(html,/name="protectPassword"/);
  assert.doesNotMatch(html,/class="category"|id="comments"/);
});
