'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-brutalist';
for(const page of pages) for(const empty of [false,true]){
  test('Brutalist renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Brutalist escapes titles and owner-supplied text', async()=>{
  const html=await render(theme,'index',{hostile:true,config:{footerText:'<b>journal</b>'}});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html,/&lt;b&gt;journal&lt;\/b&gt;/);
  assert.doesNotMatch(html,/<img src=x|<b>journal<\/b>/);
});
test('Brutalist preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="divider-curly"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
