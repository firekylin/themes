const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-simplexity';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-simplexity/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('reveals native previews and pagination with the publication header',async () => {
  const html = await render(theme,'index');
  assert.match(html,/class="simplexity-brand"/);
  assert.match(html,/<time class="entry-date"/);
  assert.match(html,/class="entry-excerpt"/);
  assert.match(html,/class="site-footer"/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
