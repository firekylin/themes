'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-alpha-stories';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Alpha Stories preserves its edition chrome and escaped article links',async()=>{
  const home=await render(theme,'index',{hostile:true});
  assert.match(home,/class="alpha-mast"/);
  assert.match(home,/class="wordmark"/);
  assert.match(home,/class="date-ledger alpha-list"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x|<script/);
});
test('native search retains query and detail delegates protection/comments to the core',async()=>{
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});

test('renders the pinned upstream attribution',async()=>{
  const html = await render(theme,'index');
  assert.ok(html.includes('<footer><a href="https://github.com/oxypteros/alpha/tree/450e5d28494b0108057b3e0ed8360c4fe42287c3">'));
});
