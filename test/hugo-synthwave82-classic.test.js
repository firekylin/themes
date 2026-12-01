'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-synthwave82-classic';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('SynthWave82 Classic preserves its edition chrome and escaped article links',async()=>{
  const home=await render(theme,'index',{hostile:true});
  assert.match(home,/class="shed-mast"/);
  assert.match(home,/class="wordmark"/);
  assert.match(home,/class="date-ledger shed-list"/);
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
 const html=await render(theme,'index');
 assert.ok(html.includes('<footer><a href="https://github.com/Mauto82/hugo-SynthWave82-classic/tree/bdf6267e81323370e1def8df5599f465d30e3cbf">'));
});
