'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-flat';
for(const page of pages) for(const empty of [false,true]){
  test('Hexo Flat renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Hexo Flat escapes content and constrains optional logo URLs', async()=>{
  const html=await render(theme,'index',{hostile:true,config:{bio:'<b>journal</b>',logoUrl:'//outside.test/logo.svg'}});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html,/&lt;b&gt;journal&lt;\/b&gt;/);
  assert.doesNotMatch(html,/<img src=x|<b>journal<\/b>|src="\/\/outside/);
  assert.match(await render(theme,'index',{config:{logoUrl:'/logo.svg'}}),/src="\/logo\.svg"/);
});
test('Hexo Flat renders responsive navigation capable of running without JS', async()=>{
  const html=await render(theme,'index');
  assert.match(html,/<details class="mobile-menu"><summary>菜单<\/summary>/);
  assert.match(html,/class="sidebar-nav" aria-label="主导航"/);
  assert.match(html,/class="content-subhead">文章索引/);
});
test('Hexo Flat preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
