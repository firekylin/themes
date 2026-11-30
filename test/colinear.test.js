'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');
const slug = 'colinear';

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
test(slug + ' renders widget links and omits the lead without a public cover', async() => {
  const markup = await render(slug,'index');
  assert.match(markup,/class="publication-widgets"/);
  assert.match(markup,/href="\/cate\/notes"/);
  assert.match(markup,/id="mast-query"/);
  assert.doesNotMatch(markup,/class="lead-banner"/);
});
