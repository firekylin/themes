'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-solstice';
for(const page of pages) for(const empty of [false,true]){
  test('Hexo Solstice renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Hexo Solstice escapes article titles and renders directional list marks', async()=>{
  const html=await render(theme,'index',{hostile:true});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html,/<img src=x|src="javascript:/);
  assert.match(html,/class="article-stream glacier-panel"/);
});
test('Hexo Solstice renders its original header hierarchy without JS',async()=>{
  const html=await render(theme,'index');
  assert.match(html,/class="site-header"/);
  assert.match(html,/class="site-title"/);
  assert.match(html,/class="index-heading"/);
  assert.match(html,/class="article-stream glacier-panel"/);
  assert.match(html,/https:\/\/github\.com\/ChPu437\/hexo-theme-solstice/);
});
test('Hexo Solstice preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
