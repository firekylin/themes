'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-sonne';
for(const page of pages) for(const empty of [false,true]){
  test('Sonne renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Sonne validates cover URLs and escapes titles and owner text', async()=>{
  const html=await render(theme,'index',{hostile:true,config:{footerText:'<b>journal</b>',heroImage:'//outside.test/example.jpg'}});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html,/&lt;b&gt;journal&lt;\/b&gt;/);
  assert.match(html,/forest\.svg/);
  assert.doesNotMatch(html,/<img src=x|<b>journal<\/b>|src="\/\/outside/);
  assert.match(await render(theme,'index',{config:{heroImage:'/woods.jpg'}}),/class="mast-image" src="\/woods\.jpg"/);
});
test('Sonne uses a full landing section only on the unfiltered first page', async()=>{
  assert.match(await render(theme,'index'),/class="mast-head landing"/);
  assert.doesNotMatch(await render(theme,'index',{currentPage:2}),/mast-head landing/);
  assert.doesNotMatch(await render(theme,'index',{kind:'tag'}),/mast-head landing/);
  assert.doesNotMatch(await render(theme,'index',{kind:'author'}),/mast-head landing/);
});
test('Sonne preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
