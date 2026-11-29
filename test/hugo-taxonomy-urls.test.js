'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const {Eta} = require('eta');
const themes = require('./hugo-taxonomy-themes.json');

const core = process.env.FIREKYLIN_CORE_PATH;
const inputs = {
  cate: [{name: '雪景 <纸>', pathname: '雪景'}, {name: 'Plain', pathname: 'acoustic-notes'}],
  tag: [{name: '进度百分号', pathname: '进度%完成'}, {name: 'Literal encoded-looking value', pathname: 'note%2F'}],
};

function createArchive() {
  if (core) {
    global.think = {datetime: () => '2026-10-28', Service: class {}};
    const Widget = require(path.resolve(core, 'src/widget/base/contents.js'));
    const widget = new Widget({ctx: {}, options: {}}, {});
    widget.push({pathname: 'taxonomy-sample', title: 'Fixture article', content: '<p>Public preview.</p>', ...inputs});
    assert(widget.next());
    return widget;
  }
  const row = Object.fromEntries(Object.entries(inputs).map(([key, values]) => [
    key, values.map(meta => ({...meta, pathname: encodeURIComponent(meta.pathname)})),
  ]));
  return {row, title: () => 'Fixture article', author: () => 'Author', date: () => '2026-10-28', content: () => '<p>Public preview.</p>'};
}

for (const theme of themes) {
  test(theme + ' keeps encoded taxonomy segments exactly once', () => {
    const archive = createArchive();
    archive.row.cate.push({name: 'skip-dot', pathname: '.'}, {name: 'skip-dotdot', pathname: '..'});
    const renderer = new Eta({views:path.join(__dirname, '..', 'packages', theme), varName:'firekylin'});
    const html = renderer.render('inc/detail', {archive, kind:'post'});
    for (const [type, entries] of Object.entries(inputs)) {
      for (const {pathname: raw} of entries) {
        const encoded = encodeURIComponent(raw);
        assert(html.includes('href="/' + type + '/' + encoded + '"'), theme + ': exact path ' + encoded);
        if (raw !== encoded) assert(!html.includes('href="/' + type + '/' + encodeURIComponent(encoded) + '"'));
      }
    }
    assert(html.includes('雪景 &lt;纸&gt;'));
    assert(!html.includes('skip-dot'));
  });
}
