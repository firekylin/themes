'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-frances-gallery';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Frances uses native grouped artwork previews, safe placeholder art and direct article links',async()=>{
  const home=await render(theme,'index',{hostile:true});
  assert.match(home,/class="frances-grid"/);
  assert.match(home,/<details name="frances-artwork"/);
  assert.match(home,/<summary><span class="tile-media">/);
  assert.match(home,/href="\/post\/article-1.html"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x|javascript:|<script/);
});
test('native search retains query and detail delegates protection/comments to the core',async()=>{
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});
