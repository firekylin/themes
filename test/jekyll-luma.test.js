const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-luma';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-luma/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('shows escaped welcome and a single link containing each title and date',async () => {
  const html=await render(theme,'index',{config:{heroTitle:'<b>Welcome</b>',heroHighlight:'<em>Notes</em>'}});
  assert.match(html,/&lt;b&gt;Welcome&lt;\/b&gt;/);
  assert.match(html,/&lt;em&gt;Notes&lt;\/em&gt;/);
  assert.match(html,/class="content-link"[^>]+>\s*<span[^>]*>[^<]+<\/span>\s*<time/);
  const search=await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
