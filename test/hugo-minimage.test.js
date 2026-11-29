'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {pages, render} = require('./port-fixture.js');
const theme = 'hugo-minimage';
for (const page of pages) {
  test(page + ' renders populated and empty Widgets', async () => {
    for (const empty of [false,true]) {
      const html = await render(theme,page,{empty});
      assert.match(html,/<main[^>]+id="main"/);
      assert.doesNotMatch(html,/undefined/);
    }
  });
}
test('Minimage keeps its editorial layout and native search/comment behavior', async () => {
  const home = await render(theme,'index',{hostile:true});
  assert.match(home,/<nav/);
  assert.match(home,/mi-archive/);
  assert.match(home,/&lt;img/);
  assert.doesNotMatch(home,/<img src=x/);
  const search = await render(theme,'search',{request:'/search.html?keyword=a%26b'});
  assert.match(search,/keyword=a%26b&amp;page=2/);
  assert.match(await render(theme,'post',{protected:true}),/protectPassword/);
  assert.doesNotMatch(await render(theme,'post',{comments:false}),/id="comments"/);
});

test('featured cards use media from readable rows only', async () => {
  const path = require('node:path');
  const {Eta} = require('eta');
  const {context} = require('./port-fixture.js');
  const eta = new Eta({views:path.join(__dirname,'..','packages',theme),varName:'firekylin'});
  for (const [page, kind] of [['index','index'],['search','search'],['index','cate'],['index','tag']]) {
    const data = context(theme, page, {kind});
    const archive = await data.widget('Widget_Archive');
    archive.stack = archive.stack.slice(0, 4);
    archive.stack[0].options.featuredImage = '/media/available.svg';
    archive.stack[1].password_protected = true;
    archive.stack[1].options.featuredImage = '/media/locked-by-state.svg';
    archive.stack[2].options = {postPasswordHash:'test-only-metadata',featuredImage:'/media/locked-by-option.svg'};
    archive.stack[3].title = '此内容被密码保护';
    archive.stack[3].options.featuredImage = '/media/locked-by-redaction.svg';
    const html = await eta.renderAsync(page,data);
    assert.match(html, /src="\/media\/available\.svg"/, kind);
    assert.doesNotMatch(html, /\/media\/locked-by-/, kind);
  }
});
