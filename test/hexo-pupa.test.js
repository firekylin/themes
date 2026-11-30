'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-pupa';
for(const page of pages) for(const empty of [false,true]){
  test('Pupa renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Pupa escapes titles and respects owner logo URL constraints', async()=>{
  const html = await render(theme,'index',{hostile:true,config:{logoUrl:'//example.test/logo.svg'}});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html,/<img src=x|src="\/\/example\.test/);
  assert.match(await render(theme,'index',{config:{logoUrl:'/images/logo.svg'}}),/src="\/images\/logo\.svg"/);
});
test('Pupa preserves password prompts, article-only counts, comments and search paging', async()=>{
  assert.match(await render(theme,'post'),/class="post-count">\s*[1-9]\d* 字词/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-count"|class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
