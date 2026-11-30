'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render} = require('./port-fixture.js');
const theme = 'hexo-frutiger-aero';
for(const page of pages) for(const empty of [false,true]){
  test('Aero renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Aero escapes titles and owner-supplied text, and validates image URLs', async()=>{
  const html=await render(theme,'index',{hostile:true,config:{profileName:'<b>journal</b>',avatarUrl:'//external.test/avatar.jpg',frameUrl:'/images/lakes.jpg'}});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html,/&lt;b&gt;journal&lt;\/b&gt;/);
  assert.match(html,/class="photo-frame" src="\/images\/lakes\.jpg"/);
  assert.doesNotMatch(html,/<img src=x|<b>journal<\/b>|src="\/\/external/);
  assert.match(await render(theme,'index'),/class="scene"/);
});
test('Aero sidebar does not consume the main route tag list', async()=>{
  const html=await render(theme,'tag');
  assert.match(html,/class="directory"[\s\S]+href="\/tag\/life">生活/);
  assert.match(html,/class="tag-pills"[\s\S]+href="\/tag\/life">生活/);
});
test('Aero preserves password prompts, native comments and search paging', async()=>{
  assert.match(await render(theme,'post'), /class="glass hentry"/);
  const protectedHtml=await render(theme,'post',{protected:true});
  assert.match(protectedHtml,/protectPassword/);
  assert.doesNotMatch(protectedHtml,/class="post-context"/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});
