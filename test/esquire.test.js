'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');
const slug = 'esquire';

for(const type of pages) test(slug + ' renders native route ' + type, async() => {
  for(const empty of [true, false]) {
    const markup = await render(slug, type, {empty});
    assert.match(markup, /id="main"/);
    assert.doesNotMatch(markup, />undefined</);
  }
});
test(slug + ' protects locked posts and keeps search pagination', async() => {
  assert.match(await render(slug, 'post', {protected:true}), /protectPassword/);
  assert.match(await render(slug, 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});
test(slug + ' escapes host text and gates comments', async() => {
  assert.match(await render(slug, 'index', {hostile:true}), /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(await render(slug, 'post', {comments:false}), /id="comments"/);
});
test(slug + ' keeps the mast and chronology on paged and search results', async() => {
  for (const options of [{},{request:'/?page=2',currentPage:2}]) {
    const markup=await render(slug,'index',options);
    assert.match(markup,/class="mast-title"/);
    assert.match(markup,/class="date-flag"/);
  }
  assert.match(await render(slug,'search',{request:'/search.html?keyword=reading'}),/class="date-flag"/);
});
