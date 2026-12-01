'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-paper-journal';
for(const page of pages) for(const empty of [false,true]){
  test('Hexo Paper renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Hexo Paper escapes article titles without interpreting summary HTML', async()=>{
  const html=await render(theme,'index',{hostile:true});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html,/<img src=x|src="javascript:/);
  assert.match(html,/class="post-name"/);
});
test('Hexo Paper retains the hand-drawn menu and archive sections without JS', async()=>{
  const html=await render(theme,'index');
  assert.match(html,/class="menu" aria-label="主导航"/);
  assert.match(html,/class="visually-hidden">纸上时光/);
  assert.match(html,/https:\/\/github\.com\/YuyingWu\/hexo-theme-paper/);
  const archive=await render(theme,'archive');
  assert.match(archive,/<h3>2026-10<\/h3>/);
  assert.match(archive,/<h2 class="stamp">分类<\/h2>/);
  assert.match(archive,/<h2 class="stamp">标签<\/h2>/);
  assert.match(await render(theme,'index',{currentPage:2}),/>文章索引</);
});
test('Hexo Paper preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
