'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');
const slug = 'bold-photography';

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
test(slug + ' renders no-script navigation and search', async() => {
  const markup = await render(slug, 'index');
  assert.match(markup, /<nav aria-label="主导航">/);
  assert.match(markup, /id="mast-query"/);
  assert.match(markup, /href="\/rss\.xml"/);
});
test('bold-photography includes public covers and excludes protected or unsafe covers', async() => {
  const { Eta } = require('eta');
  const { context } = require('./port-fixture');
  const path = require('node:path');
  const opts = context(slug, 'index', {});
  const archive = await opts.widget('Widget_Archive');
  archive.stack[0].options = { featuredImage:'/public.png' };
  archive.stack[1].options = { featuredImage:'/private.png' };
  archive.stack[1].title = '此内容被密码保护';
  archive.stack[2].options = { featuredImage:'//unsafe.example/img.png' };
  const eta = new Eta({views:path.join(__dirname,'..','packages',slug),varName:'firekylin'});
  const markup = await eta.renderAsync('index',opts);
  assert.match(markup,/src="\/public\.png"/);
  assert.doesNotMatch(markup,/private\.png|unsafe\.example/);
});

test(slug + ' never exposes a masked or protected header cover', async () => {
  const path = require('node:path');
  const {Eta} = require('eta');
  const {context} = require('./port-fixture');
  const engine = new Eta({views:path.join(__dirname,'../packages',slug),varName:'firekylin'});
  for (const [row, title, visible] of [
    [{options:{featuredImage:'/banner.svg'}}, 'Public', true],
    [{options:{featuredImage:'/banner.svg'}}, '此内容被密码保护', false],
    [{options:{featuredImage:'/banner.svg',postPasswordHash:'locked'}}, 'Protected', false],
    [{options:{featuredImage:'/banner.svg'},password_protected:true}, 'Protected', false],
    [{options:{featuredImage:'//example.test/unsafe.svg'}}, 'Public', false],
  ]) {
    const data = context(slug, 'index');
    const widget = data.widget;
    let done = false;
    data.widget = name => name === 'Widget_Contents_Post_Recent'
      ? {next:() => done ? false : (done = true),row,title:() => title, date:() => '2024-09-20', permalink:'/post/demo.html'}
      : widget(name);
    const output = await engine.renderAsync('index', data);
    assert.equal(output.includes('class="mast-image"'), visible);
  }
});
