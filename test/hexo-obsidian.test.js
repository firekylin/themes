
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('Obsidian for Hexo renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-obsidian', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('Obsidian for Hexo delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-obsidian', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-obsidian', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-obsidian', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-obsidian', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
