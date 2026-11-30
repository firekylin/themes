'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-life-tree';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Life Tree keeps its home layout and native search/comment behavior', async () => {
  const home = await render(theme,'index',{hostile:true});
  assert.match(home,/<nav/);
  assert.match(home,/class="life-tree"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});
test('Life Tree keeps accessible reading order across alternating branches', async () => {
  const home = await render(theme,'index');
  assert.match(home,/class="tree-trunk" aria-hidden="true"/);
  assert.match(home,/class="tree-item tree-right"/);
  assert(home.indexOf('山间来信') < home.indexOf('让文字回到阅读本身'));
  assert.match(home,/rel="next"/);
});
