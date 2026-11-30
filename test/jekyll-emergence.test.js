const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-emergence';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-emergence/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('shows numbered native taxonomy navigation and an escaped publication heading',async () => {
  const html = await render(theme,'index',{config:{publicationTitle:'<b>Notes</b>'}});
  assert.match(html,/&lt;b&gt;Notes&lt;\/b&gt;/);
  assert.match(html,/class="taxonomy-tabs"/);
  assert.match(html,/class="entry-no" aria-hidden="true">01/);
  assert.match(html,/href="\/cate\/notes"/);
  const category = await render(theme,'index',{kind:'cate'});
  assert.match(category,/href="\/cate\/notes" aria-current="page"/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
