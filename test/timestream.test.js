'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { pages, render, context } = require('./port-fixture');
const { Eta } = require('eta');
const path = require('node:path');

for (const page of pages) {
  test(`Timestream renders ${page} with or without rows`, async () => {
    for (const empty of [false, true]) {
      const html = await render('timestream', page, { empty });
      assert.match(html, /class="time-footer"/);
      assert.match(html, /class="time-main"/);
      assert.doesNotMatch(html, />undefined</);
    }
  });
}

test('Timestream keeps the year groups and escapes metadata', async () => {
  const html = await render('timestream', 'index', {
    hostile: true,
  });
  assert.match(html, /class="timeline-entry"/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x|javascript:invalid/);
});

test('Timestream preserves search parameters and delegates comment and protected form rendering', async () => {
  const search = await render('timestream', 'search', { request: '/search.html?keyword=a%26b' });
  assert.match(search, /keyword=a%26b&amp;page=2/);
  assert.match(await render('timestream', 'post', { protected: true }), /protectPassword/);
  assert.doesNotMatch(await render('timestream', 'post', { comments: false }), /id="comments"/);
});

test('Timestream renders legitimate attachments', async () => {
  const ctx = context('timestream', 'attachment');
  (await ctx.widget('Widget_Archive')).stack[0].options = {
    attachment: { mime: 'audio/mpeg', url: '/uploads/episode.mp3', name: 'Episode' },
  };
  const html = await new Eta({
    views: path.join(__dirname, '../packages/timestream'), varName: 'firekylin'
  }).renderAsync('attachment', ctx);
  assert.match(html, /<audio .*src="\/uploads\/episode.mp3"/);
  assert.match(html, /href="\/uploads\/episode.mp3" download/);
});


test('Timestream groups already paged entries by year and hides intro on nonhome listings',async()=>{
 const ctx=context('timestream','index',{config:{timelineTitle:'Decades of <notes>'}});
 const arc=await ctx.widget('Widget_Archive');
 arc.date=function(format){return format==='YYYY'?(this.row.id<3?'2026':'2025'):'2026-02-03';};
 const html=await new Eta({views:path.join(__dirname,'../packages/timestream'),varName:'firekylin'}).renderAsync('index',ctx);
 assert.match(html,/Decades of &lt;notes&gt;/);
 assert.equal((html.match(/class="timeline-year"/g)||[]).length,2);
 assert.doesNotMatch(await render('timestream','index',{kind:'author',request:'/author/writer'}),/class="timeline-intro"/);
});
