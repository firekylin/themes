'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-aerotwist';
for(const page of pages) for(const empty of [false,true]){
  test('Hexo Aerotwist renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Hexo Aerotwist escapes article titles in the mast and list', async()=>{
  const html=await render(theme,'index',{hostile:true});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html,/<img src=x|src="javascript:/);
  assert.match(html,/class="entry-link"/);
});
test('Hexo Aerotwist renders a homepage mast and native mobile disclosure without JS', async()=>{
  const html=await render(theme,'index');
  assert.match(html,/<details class="mobile-menu"><summary>菜单<\/summary>/);
  assert.match(html,/class="desktop-menu" aria-label="主导航"/);
  assert.match(html,/class="mast-head landing"/);
  assert.match(html,/<h1><a href="\/post\/article-1.html">山间来信/);
  assert.match(await render(theme,'index',{empty:true}),/<h1>纸上时光<\/h1>/);
  const page=await render(theme,'index',{currentPage:2});
  assert.doesNotMatch(page,/class="mast-head landing"/);
  assert.match(page,/>文章索引</);
});
test('Hexo Aerotwist preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
