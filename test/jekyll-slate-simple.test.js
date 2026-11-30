const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-slate-simple';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-slate-simple/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('uses the native paper panels, previews and pagination',async () => {
  const html=await render(theme,'index',{hostile:true});
  assert.match(html,/class="slate-panel"/);
  assert.match(html,/class="panel-fallback"/);
  assert.doesNotMatch(html,/javascript:alert/);
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  const search=await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
