'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {pages,render,context} = require('./port-fixture.js');
const theme = 'hexo-trefoil';

for(const page of pages) for(const empty of [false,true]){
  test('Trefoil renders ' + page + (empty?' without records':' with records'), async()=>{
    const html = await render(theme,page,{empty});
    assert.match(html,/<main id="main"/);
    assert.match(html,/纸上时光/);
    assert.doesNotMatch(html,/>undefined</);
  });
}
test('Trefoil keeps category groups, option URL validation, and escaping', async()=>{
  const {Eta} = require('eta');
  const path = require('node:path');
  const cfg = context(theme,'index',{config:{siteLogo:'/media/logo.svg'}});
  const archive = await cfg.widget('Widget_Archive');
  archive.stack[0].fields = {seriesName:'随笔',seriesCategory:'雪景',subtitle:'春天'};
  const eta = new Eta({views:path.join(__dirname,'../packages',theme),varName:'firekylin'});
  const home = await eta.renderAsync('index',cfg);
  assert.match(home,/<h2><a href="\/cate\/%E9%9B%AA%E6%99%AF">随笔<\/a><\/h2>/);
  assert.match(home,/：春天/);
  assert.match(home,/<h2>单篇文章<\/h2>/);
  assert.match(home,/src="\/media\/logo.svg"/);
  const hostile = await render(theme,'index',{hostile:true,config:{siteLogo:'//evil.example/logo'}});
  assert.match(hostile,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(hostile,/src="\/\/evil|<script>bad\(\)/);
});
test('Trefoil keeps native search pagination and comment/password behavior', async()=>{
  assert.match(await render(theme,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
  assert.match(await render(theme,'post'),/id="comments"/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{protected:true}),/class="post-context"/);
});
