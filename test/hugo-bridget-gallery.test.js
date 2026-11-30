'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-bridget-gallery';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Bridget Gallery keeps its home layout and native search/comment behavior', async () => {
  const home = await render(theme,'index',{hostile:true});
  assert.match(home,/<nav/);
  assert.match(home,/class="print-index"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});
test('gallery adds its exhibit only to the first unfiltered page', async () => {
  assert.match(await render(theme,'index'),/class="print-stage"/);
  assert.doesNotMatch(await render(theme,'search'),/class="print-stage"/);
  assert.doesNotMatch(await render(theme,"index",{currentPage:2}),/class="print-stage"/);
  assert.doesNotMatch(await render(theme,"index",{kind:"cate"}),/class="print-stage"/);
});
