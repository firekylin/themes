const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'astro-biluo-journal';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/astro-biluo-journal/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('renders the distinctive home presentation and native article links',async () => {
  const html = await render(theme,'index',{config:{welcomeText:'<b>Example</b>'}});
  assert.match(html,/class="biluo-intro"/);
  assert.match(html,/&lt;b&gt;Example/);
  const list = await render(theme,'index',{kind:'cate'});
  assert.match(list,/<h1>随笔<\/h1>/);
  assert.doesNotMatch(list, /biluo-copy|biluo-mark/);
  assert.match(list,/class="content-link" href="\/post\/article-1.html"/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
