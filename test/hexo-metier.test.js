'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {render,pages} = require('./port-fixture');
const name = 'hexo-metier';

for (const page of pages) for (const empty of [false,true]) {
  test('Métier renders ' + page + (empty?' with no records':' with records'), async () => {
    const html = await render(name,page,{empty});
    assert.match(html, /<main id="main"/);
    assert.match(html, /纸上时光/);
    assert.doesNotMatch(html, />undefined</);
  });
}

test('Métier renders configured covers and refuses unsafe URLs', async () => {
  const html = await render(name,'index',{config:{eyecatchImage:'/owned-cover.jpg',logo:'https://example.test/logo.png'}});
  assert.match(html,/class="eyecatch-image" src="\/owned-cover.jpg"/);
  assert.match(html,/src="https:\/\/example.test\/logo.png"/);
  const safe = await render(name,'index',{config:{eyecatchImage:'//example.test/x',logo:'javascript:alert(1)'}});
  assert.doesNotMatch(safe,/src="(?:\/\/example\.test|javascript:)/);
  assert.match(safe,/class="blog-logo"/);
});

test('Métier preserves comment delegation, password prompts and search pagination', async () => {
  assert.match(await render(name,'post'),/id="comments"/);
  assert.doesNotMatch(await render(name,'post',{comments:false}),/id="comments"/);
  assert.match(await render(name,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(name,'post',{protected:true}),/bottom-teaser/);
  assert.match(await render(name,'search',{request:'/search.html?keyword=light%26shade'}),/keyword=light%26shade&amp;page=2/);
});

test('Métier escapes article-list titles and taxonomy labels', async () => {
  const html = await render(name,'index',{hostile:true});
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html,/&lt;script&gt;bad\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(html,/<img src=x|<script>bad\(\)/);
});
