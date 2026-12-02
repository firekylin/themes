'use strict';

// Installs the distribution into a disposable SQLite Firekylin site.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {spawn, execFileSync} = require('node:child_process');
const {createRequire} = require('node:module');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const theme = 'jekyll-collider';
const repository = path.resolve(__dirname, '../..');
const core = process.env.FIREKYLIN_CHECKOUT;
if (!core) throw Error('Set FIREKYLIN_CHECKOUT');
const port = Number(process.env.JEKYLL_COLLIDER_TEST_PORT || 9073);
const origin = 'http://127.0.0.1:' + port;
const coreRequire = createRequire(path.join(core, 'package.json'));
const sqliteRequire = createRequire(coreRequire.resolve('think-model-sqlite'));
const Database = sqliteRequire('better-sqlite3');
const site = fs.mkdtempSync(path.join(os.tmpdir(), theme + '-'));
let server, db, browser;
const rows = [
  ['笔记本里的小事', 'hello'],
  ['A small library of things worth keeping', 'library'],
  ['春天的第一杯茶', 'tea'],
  ['Walking in the mountains', 'mountains'],
  ['留给散步的时间', 'walking'],
  ['The slow arrival of autumn', 'autumn']
];

(async () => {
  await require(path.join(core, 'lib/cli')).run([
    'new', site, '--db-type', 'sqlite', '--db-path', 'data/firekylin.sqlite',
    '--site-title', 'Collider', '--site-url', origin, '--admin-user', 'fixture-admin',
    '--admin-password', crypto.randomBytes(24).toString('hex'), '--admin-email',
    'fixture@example.invalid', '--non-interactive', '--skip-install'
  ]);
  const configFile = path.join(site, 'firekylin.config.js');
  const config = require(configFile);
  config.server = {host:'127.0.0.1', port, proxy:false};
  fs.writeFileSync(configFile, 'module.exports = ' + JSON.stringify(config));
  execFileSync('python3', ['-c', `
import importlib.util, pathlib
r = pathlib.Path(${JSON.stringify(repository)})
s = importlib.util.spec_from_file_location('builder', r/'scripts/build-registry.py')
m = importlib.util.module_from_spec(s)
s.loader.exec_module(m)
d = r/'packages'/${JSON.stringify(theme)}
m.build_theme(d, r, m.theme_files(d))
`]);
  const {ThemeInstaller} = require(path.join(core, 'src/service/theme-installer'));
  const installer = new ThemeInstaller({
    themesPath:path.join(site,'themes'), backupPath:path.join(site,'backups'),
    firekylinVersion:coreRequire('./package.json').version
  });
  await installer.install(fs.readFileSync(path.join(repository,'dist', theme + '-0.1.0.zip')));
  db = new Database(path.join(site, 'data/firekylin.sqlite'));
  function set(key, value) {
    db.prepare('INSERT INTO fk_options (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,value);
  }
  set('theme', theme);
  set('postsListSize','4');
  set('description','A journal about making things and paying attention.');
  set('navigation',JSON.stringify([{url:'/',label:'首页'},{url:'/page/about.html',label:'关于'}]));
  set('themeConfig',JSON.stringify({cover:'/themes/'+theme+'/res/hills.svg'}));
  db.exec('DELETE FROM fk_post; DELETE FROM fk_post_cate; DELETE FROM fk_post_tag;');
  const insert = db.prepare(`
    INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options)
    VALUES (1,@type,@status,@title,@slug,@summary,@markdown,@content,0,@date,@date,@public,0,@options)
  `);
  const date = '2026-10-28 12:00:00';
  function add(title, slug, options = {}) {
    insert.run({title,slug,summary:'A short note about small details and the ideas worth keeping.',type:0,status:3,public:1,markdown:'',
      content:'<p>A short note from the notebook.</p>',date,options:'{}',...options});
  }
  const htmlSummary = '<p>Fixture <strong>formatted</strong> &amp; &copy; notes</p><p>Second line</p>';
  const longSummary = '<p>' + '羽&#x1F3F8;'.repeat(112) + '最后</p>';
  for (const [i, [title,slug]] of rows.entries()) {
    add(title, slug, {...(i===2?{summary:htmlSummary}:i===3?{summary:longSummary}:i===5?{summary:'<p>LOCKED_SUMMARY_MARKER</p>'}:{}),options:i===5?JSON.stringify({postPasswordHash:'fixture-unused-hash',featuredImage:'/protected-cover-fixture.svg'}):'{}',date:(i<2?'2026-10-':'2025-10-') + (28-i) + ' 12:00:00',
      content:'<p>There are days when the best part of writing is noticing what is already here.</p><h2 id="notes">Notes to keep</h2><p>Ordinary details make good stories.</p><pre><code>' + 'quiet_code_fixture_'.repeat(30) + '</code></pre><h3 id="fin">Finishing up</h3><p>Write one sentence tomorrow.</p>'});
  }
  add('About the notebook','about',{type:1});
  add('Hidden Fixture','private',{public:0});
  add('Unpublished Fixture','draft',{status:0});
  add('Illustration attachment','fixture',{type:2,options:JSON.stringify({
    attachment:{url:'/themes/' + theme + '/res/fixture.svg',mime:'image/svg+xml',name:'Illustration'}
  })});
  fs.writeFileSync(path.join(site,'themes',theme,'res','fixture.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#27575a"/><circle cx="150" cy="116" r="47" fill="#d3bb93"/><path d="M40 291 Q53 190 150 183 Q247 190 260 291Z" fill="#538784"/><path d="M94 97 Q114 51 189 60 L217 84 142 110Z" fill="#193a40"/><path d="M150 56 L222 76 145 93 70 76Z" fill="#192d33"/></svg>');
  fs.writeFileSync(path.join(site,'themes',theme,'res','hills.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="340"><rect width="1200" height="340" fill="#d9e2dd"/><path d="M0 305 Q120 224 225 238 T420 276 T606 201 T792 263 T1000 202 T1200 226 V340 H0Z" fill="#497d70"/><path d="M0 310 Q181 281 315 311 T567 276 T790 305 T999 276 T1200 267 V340 H0Z" fill="#1b544b"/></svg>');
  db.exec(`
    INSERT INTO fk_cate(name,pathname) VALUES ('随笔','notes');
    INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE pathname='hello';
    INSERT INTO fk_cate(name,pathname,pid) SELECT '子分类百分号','手记分类%',id FROM fk_cate WHERE pathname='notes';
    INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='手记分类%') FROM fk_post WHERE pathname='hello';
    INSERT INTO fk_tag(name,pathname) VALUES ('生活','life'),('手记百分号','手记%');
    INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE pathname='hello';
    INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='手记%') FROM fk_post WHERE pathname='hello';
  `);
  server = spawn(process.execPath,[path.join(core,'bin/firekylin.js')],{cwd:site,stdio:['ignore','ignore','pipe']});
  let errors = '';
  server.stderr.on('data', chunk => {errors += chunk;});
  for (let i = 0; ; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i >= 149) throw Error('Site startup failed: ' + errors);
    await new Promise(resolve => setTimeout(resolve,200));
  }
  if (process.env.JEKYLL_COLLIDER_HTTP_ONLY === '1') {
    for (const route of ['/','/?page=2','/post/hello.html','/page/about.html','/attachment/fixture.html','/archives','/categories','/tags','/tag/life','/cate/notes','/search.html?keyword=library']) {
      const response = await fetch(origin+route);
      assert.equal(response.status,200,route);
      const html = await response.text();
      assert.match(html,/<main\b[^>]*\sid="main"(?=[\s>])[^>]*>/);
      assert.doesNotMatch(html,/Hidden Fixture|Unpublished Fixture|undefined/,route);
    }
    console.log('11 installed SQLite HTTP routes passed (browser not run)');
    return;
  }
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
  const context = await browser.newContext({colorScheme:'light',javaScriptEnabled:false});
  await context.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  const page = await context.newPage();
  const browserErrors = [];
  page.on('pageerror',error => browserErrors.push(String(error)));
  page.on('response', response => {
    if (response.url().startsWith(origin+'/themes/') && response.status() >= 400)
      browserErrors.push(response.status() + ' ' + response.url());
  });
  const routes = ['/','/?page=2','/post/hello.html','/page/about.html','/attachment/fixture.html','/archives','/categories','/tags','/tag/life','/cate/notes','/search.html?keyword=library'];
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    for (const route of routes) {
      const response = await page.goto(origin+route);
      assert.equal(response.status(),200,route+' '+errors);
      assert.equal(await page.locator('main').count(),1,route);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'Viewport overflow: ' + route);
      assert.doesNotMatch(await page.locator('main').innerText(),/Hidden Fixture|Unpublished Fixture|undefined/,route);
    }
    await page.goto(origin+'/categories');
    const child=page.getByRole('link',{name:'子分类百分号',exact:true});
    const childURL='/cate/'+encodeURIComponent('手记分类%');
    assert.equal(await child.getAttribute('href'),childURL,'Nested taxonomy pathname must not be encoded twice');
    const [childResponse]=await Promise.all([
      page.waitForResponse(response=>new URL(response.url()).pathname===childURL),
      child.click()
    ]);
    assert.equal(childResponse.status(),200);
    assert.match(await page.locator('main').innerText(),/笔记本里的小事/);
    await page.goto(origin+'/archives');
    const archiveRow=page.locator('.year-group .title-list').first();
    const archiveTitle=await archiveRow.locator('h3').boundingBox();
    const archiveDate=await archiveRow.locator('time').boundingBox();
    const archiveBounds=await archiveRow.boundingBox();
    assert(archiveTitle.width>=archiveBounds.width*0.65, 'Archive title must not occupy the narrow row-number column');
    assert(width===1440
      ? archiveDate.x>=archiveTitle.x+archiveTitle.width
      : archiveDate.y>=archiveTitle.y+archiveTitle.height-1 && Math.abs(archiveDate.x-archiveTitle.x)<2,
    'Archive date should sit beside the title on desktop and below it on mobile');
    await page.goto(origin);
    assert.equal(await page.locator('.title-list').count(),4);
    assert.equal(await page.locator('.site-brand').textContent(),'Collider');
    const nav=page.getByRole('navigation',{name:'主导航'});
    assert(await nav.isVisible());
    assert.equal(await nav.locator('.subscribe-link').getAttribute('href'),'/rss.xml');
    const excerpts=await page.locator('.entry-excerpt').allTextContents();
    assert.equal(excerpts[0],'A short note about small details and the ideas worth keeping.');
    assert.equal(excerpts[2],'Fixture formatted & © notes Second line');
    assert.equal(excerpts[3],'羽🏸'.repeat(110)+'…');
    assert.equal(await page.locator('.entry-excerpt strong, .entry-excerpt img').count(),0);
    const landing=page.locator('.collider-mast.landing');
    const hero=await landing.boundingBox();
    const feed=await page.locator('#latest').boundingBox();
    assert(hero.height>=400 && feed.y>=hero.y+hero.height);
    assert.match(await landing.evaluate(el=>getComputedStyle(el).backgroundImage),/particles\.svg/);
    const jump=landing.getByRole('link',{name:'浏览文章'});
    await jump.focus(); await page.keyboard.press('Enter'); await page.waitForURL('**/#latest');
    const archives=nav.getByRole('link',{name:'归档'});
    await archives.focus(); await page.keyboard.press('Enter'); await page.waitForURL('**/archives');
    await page.goto(origin);
    const row=page.locator('.title-list').first();
    const title=await row.locator('h3 a').boundingBox();
    const date=await row.locator('time').boundingBox();
    assert(date.y>=title.y+title.height-1);
    assert.equal(await page.locator('.pagination [aria-current=page]').innerText(),'1');
    assert.equal(await page.locator('.pagination ol a').first().getAttribute('href'),'/?page=2');
    assert.equal(await page.locator(".pagination a[rel=next]").count(),1);
    assert.equal(await page.locator(".pagination span[aria-disabled=true]").count(),1);
    await page.goto(origin);
    assert.equal(await page.locator('.title-list time').first().innerText(),'2026-10-28');
    await page.screenshot({path:path.join(__dirname,'home-'+width+'.png')});
    await page.locator('a[rel=next]').click();
    await page.waitForURL('**/?page=2');
    assert.equal(await page.locator('.title-list').count(),2);
    assert.doesNotMatch(await page.locator('main').innerText(),/LOCKED_SUMMARY_MARKER/);
    assert.match(await page.locator('main').innerText(),/此文章受密码保护/);
    assert.equal(await page.locator('img[src*=protected-cover-fixture]').count(),0);
    await page.goto(origin+'/post/hello.html');
    assert.equal(await page.locator('.post-header h1').innerText(),'笔记本里的小事');
    assert.equal(await page.locator('.post-content h2').first().getAttribute('id'),'notes');
    assert.equal(await page.locator('.post-line time').innerText(),'2026-10-28');

    assert.equal(await page.locator('.post-neighbors a').first().getAttribute('href'),'/post/library.html');
    await page.screenshot({path:path.join(__dirname,'post-'+width+'.png')});
    const tag=page.getByRole('link',{name:'#手记百分号'});
    assert.equal(await tag.getAttribute('href'), '/tag/'+encodeURIComponent('手记%'));
    assert.equal((await page.goto(origin+await tag.getAttribute('href'))).status(),200);
    assert.equal((await page.goto(origin+'/post/autumn.html')).status(),200);
    assert(await page.locator('input[name=protectPassword]').isVisible());
    assert.equal(await page.locator('img[src*=protected-cover-fixture]').count(),0);
    await page.goto(origin+'/attachment/fixture.html');
    assert.equal(await page.locator('.attachment-media a[download]').innerText(),'Illustration');
    assert(await page.locator('.attachment-media img').evaluate(img => img.complete && img.naturalWidth > 0));
  }
  await context.close();

  const nojs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const plain = await nojs.newPage();
  await plain.goto(origin);
  await plain.keyboard.press('Tab');
  assert(await plain.locator('.skip-link').evaluate(el=>el===document.activeElement));
  const search=plain.locator('#rail-keyword');
  await search.fill('library');
  await search.press('Enter');
  await plain.waitForURL('**/search.html?keyword=library');
  assert.match(await plain.locator('main').innerText(),/A small library/i);
  await nojs.close();
  assert.deepEqual(browserErrors,[]);
  console.log('22 installed SQLite browser routes; Collider particle landing canvas and native jump and keyboard navigation, search, pagination, adjacent posts, native article markup and attachments verified');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  if (server) server.kill('SIGTERM');
  if (db) db.close();
  fs.rmSync(site,{recursive:true,force:true});
});
