'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-news-desk';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Hugo News Desk keeps its home layout and native search/comment behavior', async () => {
  const home = await render(theme,'index',{hostile:true});
  assert.match(home,/<nav/);
  assert.match(home,/class="recent-reports"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});
test('edition renders the lead and grouped reports', async () => {
  const home = await render(theme,'index');
  assert.match(home,/news-lead/);
  assert.match(home,/近期报道/);
  assert.match(home,/主题目录/);
  const more = await render(theme,'index',{currentPage:2});
  assert.doesNotMatch(more,/news-lead/);
});
