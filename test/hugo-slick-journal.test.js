'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-slick-journal';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Slick Journal keeps its home layout and native search/comment behavior', async () => {
  const home = await render(theme,'index',{hostile:true});
  assert.match(home,/<nav/);
  assert.match(home,/class="slick-feed"/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});
test('Slick keeps separate mast identity and menu with a plain excerpt feed', async () => {
  const home=await render(theme,'index',{config:{subtitle:'Weekend journal'}});
  assert.match(home,/class="mast-identity"/);
  assert.match(home,/Weekend journal/);
  assert.match(home,/class="mast-nav"/);
  assert.match(home,/class="entry-excerpt"/);
});

test('listing and search decode rendered summary text once before escaping and truncating', async () => {
  const path = require('node:path');
  const {Eta} = require('eta');
  const {context} = require('./port-fixture.js');
  const eta = new Eta({views:path.join(__dirname,'../packages',theme), varName:'firekylin'});
  for(const route of ['index','search']){
    const request = route === 'index' ? '/' : '/search.html?keyword=tom';
    const ctx=context(theme,route,{request});
    const archive=await ctx.widget('Widget_Archive');
    archive.stack[0].summary='<p>Tom &amp; Jerry &lt;b&gt; &#x1F3F8; &#39; &amp;lt; &nbsp;</p>';
    archive.stack[1].summary='<p>'+('x'.repeat(239))+'&#x1f3f8; surplus</p>';
    const html=await eta.renderAsync(route,ctx);
    assert.match(html,/Tom &amp; Jerry &lt;b&gt; 🏸 (?:&#39;|&#x27;|&#039;) &amp;lt; \u00a0/);
    assert.doesNotMatch(html,/Tom &amp;amp; Jerry|Tom &amp; Jerry <b>|surplus/);
    assert.match(html,new RegExp('x{239}🏸\\.\\.\\.'));
  }
});
