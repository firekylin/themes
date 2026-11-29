
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('CitrusGrid renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('astro-citrusgrid', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('CitrusGrid delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('astro-citrusgrid', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('astro-citrusgrid', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('astro-citrusgrid', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('astro-citrusgrid', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
