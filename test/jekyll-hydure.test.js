const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render, pages} = require('./port-fixture');
const theme = 'jekyll-hydure';

for (const route of pages) {
  test(route + ' renders with populated and empty native Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,route,{empty});
      assert.equal((html.match(/<main\b/g)||[]).length,1);
      assert.match(html,/jekyll-hydure/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('renders the distinctive home presentation and native article links',async () => {
  const html = await render(theme,'index',{config:{footerText:'<b>Example</b>'}});
  assert.match(html,/class="hydure-rail"/);
  assert.match(html,/&lt;b&gt;Example/);
  const list = await render(theme,'index',{kind:'cate'});
  assert.match(list,/<h1>随笔<\/h1>/);
  assert.match(list,/class="content-link" href="\/post\/article-1.html"/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
});
test('uses a native cover only for a valid local or HTTP URL', async () => {
  assert.match(await render(theme, 'index', {config:{cover:'/uploads/test.png'}}), /class="rail-cover" src="\/uploads\/test\.png"/);
  for (const cover of ['javascript:alert(1)', '//third-party.example/picture.png', '/\\third-party.example/picture.png']) {
    assert.doesNotMatch(await render(theme,'index',{config:{cover}}),/class="rail-cover"/);
  }
});
test('keeps the native unlock form without article metadata', async () => {
  const html = await render(theme,'post',{protected:true});
  assert.match(html,/name="protectPassword"/);
  assert.doesNotMatch(html,/class="category"|id="comments"/);
});
