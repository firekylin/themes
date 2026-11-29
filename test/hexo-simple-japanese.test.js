
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');

for (const page of pages) {
  test('SimpleJapanese renders populated and empty ' + page, async () => {
    for (const empty of [false, true]) {
      const html = await render('hexo-simple-japanese', page, {empty});
      assert.match(html, /<main id="main"/);
      assert.match(html, /纸上时光/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}
test('SimpleJapanese delegates comments and preserves server-side search pagination', async () => {
  assert.match(await render('hexo-simple-japanese', 'post'), /id="comments"/);
  assert.doesNotMatch(await render('hexo-simple-japanese', 'post', {comments:false}), /id="comments"/);
  assert.match(await render('hexo-simple-japanese', 'post', {protected:true}), /protectPassword/);
  assert.match(await render('hexo-simple-japanese', 'search', {request:'/search.html?keyword=light%26shade'}), /keyword=light%26shade&amp;page=2/);
});

test('cover requires a non-protected listing row even if redaction retains options', async () => {
  const { Eta } = require('eta');
  const { context } = require('./port-fixture');
  const path = require('node:path');
  const marker = '/synthetic-protected-cover.svg';
  const theme = 'hexo-simple-japanese';
  for (const variant of ['public', 'hash', 'flag', 'redacted']) {
    const fixture = context(theme, 'index');
    const row = (await fixture.widget('Widget_Archive')).stack[0];
    row.options = { featuredImage: marker };
    if (variant === 'hash') row.options.postPasswordHash = 'test-only';
    if (variant === 'flag') row.password_protected = true;
    if (variant === 'redacted') row.title = '此内容被密码保护';
    const eta = new Eta({ views: path.join(__dirname, '..', 'packages', theme), varName: 'firekylin' });
    assert.equal((await eta.renderAsync('index', fixture)).includes(marker), variant === 'public', variant);
  }
});
