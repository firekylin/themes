
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Flux-palette renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-flux-palette', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Flux-palette delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-flux-palette', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-flux-palette', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-flux-palette', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-flux-palette', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});

test('the palette setting accepts Paper & Ink and Solar Amber, rejecting unknown values',async()=>{
  for(const palette of ['paper','solar','unknown',undefined]){
    const expected = ['paper','solar'].includes(palette) ? palette : 'auto';
    assert.match(await render('hexo-flux-palette','index',{config:{palette}}),new RegExp('data-palette="' + expected + '"'));
  }
});
