'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pages, render} = require('./port-fixture');
const slug = 'dusk-to-dawn';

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
test('dusk-to-dawn includes public covers and excludes protected or unsafe covers', async() => {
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

test(slug + ' preserves the already encoded CJK and literal-percent child pathname', async () => {
  const path = require('node:path');
  const {Eta} = require('eta');
  const {context} = require('./port-fixture');
  const engine = new Eta({views:path.join(__dirname,'../packages',slug),varName:'firekylin'});
  const data = context(slug,'cate');
  const widget = data.widget;
  data.widget = async name => {
    const value = await widget(name);
    if(name === 'Widget_Metas_Category_List') value.stack[0].children[0].pathname = encodeURIComponent('读书100%');
    return value;
  };
  const output = await engine.renderAsync('cate',data);
  assert.equal(output.split('/cate/' + encodeURIComponent('读书100%')).length-1, 2);
});
