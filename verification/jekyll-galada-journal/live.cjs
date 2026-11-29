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

const theme = 'jekyll-galada-journal';
const repository = path.resolve(__dirname, '../..');
const core = process.env.FIREKYLIN_CHECKOUT;
if (!core) throw Error('Set FIREKYLIN_CHECKOUT');
const port = Number(process.env.JEKYLL_GALADA_JOURNAL_TEST_PORT || 8979);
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
    '--site-title', 'Galada Journal Notebook', '--site-url', origin, '--admin-user', 'fixture-admin',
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
  set('description','A quiet place for words, walking, and ideas.');
  set('navigation',JSON.stringify([{url:'/',label:'首页'},{url:'/page/about.html',label:'关于'}]));
  set('themeConfig',JSON.stringify({authorName:'Seeded Notebook',footerText:'A small, ad-free reading corner'}));
  db.exec('DELETE FROM fk_post; DELETE FROM fk_post_cate; DELETE FROM fk_post_tag;');
  const insert = db.prepare(`
    INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options)
    VALUES (1,@type,@status,@title,@slug,@title,@markdown,@content,0,@date,@date,@public,0,@options)
  `);
  const date = '2026-10-28 12:00:00';
  function add(title, slug, options = {}) {
    insert.run({title,slug,type:0,status:3,public:1,markdown:'',
      content:'<p>A short note from the notebook.</p>',date,options:'{}',...options});
  }
  for (const [i, [title,slug]] of rows.entries()) {
    add(title, slug, {date:'2026-10-' + (28-i) + ' 12:00:00',
      content:'<p>There are days when the best part of writing is noticing what is already here.</p><h2 id="notes">Notes to keep</h2><p>Ordinary details make good stories.</p><pre><code>' + 'quiet_code_fixture_'.repeat(30) + '</code></pre><h3 id="fin">Finishing up</h3><p>Write one sentence tomorrow.</p>'});
  }
  add('About the notebook','about',{type:1});
  add('Hidden Fixture','private',{public:0});
  add('Unpublished Fixture','draft',{status:0});
  add('Illustration attachment','fixture',{type:2,options:JSON.stringify({
    attachment:{url:'/themes/' + theme + '/res/fixture.svg',mime:'image/svg+xml',name:'Illustration'}
  })});
  fs.writeFileSync(path.join(site,'themes',theme,'res','fixture.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="210"><rect width="400" height="210" fill="#263b55"/><circle fill="#cfdbde" cx="318" cy="67" r="27"/><path fill="#647e8d" d="M0 172 84 125 153 154 239 74 333 147 400 123V210H0Z"/><path fill="#91a7a6" d="m0 191 96-41 64 29 63-24 82 34 95-36v57H0Z"/></svg>');
  db.exec(`
    INSERT INTO fk_cate(name,pathname) VALUES ('随笔','notes');
    INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE pathname='hello';
    INSERT INTO fk_tag(name,pathname) VALUES ('生活','life');
    INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE pathname='hello';
  `);
  const updateOptions = db.prepare('UPDATE fk_post SET options=? WHERE pathname=?');
  const media = '/themes/' + theme + '/res/fixture.svg';
  updateOptions.run(JSON.stringify({featuredImage:media}),'hello');
  updateOptions.run(JSON.stringify({featuredImage:media}),'library');
  updateOptions.run(JSON.stringify({featuredImage:'/themes/' + theme + '/res/locked-cover.svg',postPasswordHash:'protected-fixture'}),'tea');
  server = spawn(process.execPath,[path.join(core,'bin/firekylin.js')],{cwd:site,stdio:['ignore','ignore','pipe']});
  let errors = '';
  server.stderr.on('data', chunk => {errors += chunk;});
  for (let i = 0; ; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i >= 149) throw Error('Site startup failed: ' + errors);
    await new Promise(resolve => setTimeout(resolve,200));
  }
  if (process.env.JEKYLL_GALADA_JOURNAL_HTTP_ONLY === '1') {
    for (const route of ['/','/?page=2','/post/hello.html','/page/about.html','/attachment/fixture.html','/archives','/categories','/tags','/tag/life','/cate/notes','/search.html?keyword=library']) {
      const response = await fetch(origin+route);
      assert.equal(response.status,200,route);
      const html = await response.text();
      assert.match(html,/<main id="main">/);
      assert.doesNotMatch(html,/locked-cover\.svg/,route);
      assert.doesNotMatch(html,/Hidden Fixture|Unpublished Fixture|undefined/,route);
    }
    console.log('11 installed SQLite HTTP routes passed (browser not run)');
    return;
  }
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
  const context = await browser.newContext({colorScheme:'light'});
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
      assert.equal(response.status(),200,route);
      assert.equal(await page.locator('main').count(),1,route);
      assert.doesNotMatch(await page.content(),/locked-cover\.svg/,route);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'Viewport overflow: ' + route);
      assert.doesNotMatch(await page.locator('main').innerText(),/Hidden Fixture|Unpublished Fixture|undefined/,route);
    }
    await page.goto(origin);
    assert.equal(await page.locator('.title-list').count(),4);
    assert(await page.locator('.galada-intro h1').isVisible());
    const lead = await page.locator('.galada-lead').boundingBox();
    const cards = await page.locator('.galada-cards').boundingBox();
    const rail = await page.locator('.galada-tools').boundingBox();
    const sizes = await page.locator('.galada-card').evaluateAll(es=>es.map(e=>({x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth})));
    assert.equal(sizes.length,3);
    assert.ok(lead.y+lead.height < cards.y);
    if(width===1440) {
      assert.ok(sizes[0].x<sizes[1].x && sizes[0].y===sizes[1].y);
      assert.ok(rail.x>cards.x+cards.width && Math.abs(cards.y-rail.y)<4);
      assert.ok(lead.width > cards.width*1.4);
    } else {
      assert.equal(sizes[0].x,sizes[1].x);
      assert.ok(sizes[0].y<sizes[1].y && rail.y>cards.y+cards.height);
    }
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(42, 45, 53)');
    assert.equal(await page.locator('.galada-lead-cover').evaluate(e=>getComputedStyle(e).filter),'grayscale(1) brightness(0.7)');
    assert.equal(await page.locator('.galada-card-visual img').count(),1);
    assert.ok(await page.locator('.galada-lead .content-link').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)) >= 32);
    assert.equal(await page.locator('.title-list time').first().innerText(),'2026-10-28');
    await page.screenshot({path:path.join(__dirname,'home-'+width+'.png')});
    await page.locator('a[rel=next]').click();
    await page.waitForURL('**/?page=2');
    assert.equal(await page.locator('.title-list').count(),2);
    await page.goto(origin+'/post/hello.html');
    assert.equal(await page.locator('.post-header h1').innerText(),'笔记本里的小事');
    assert.equal(await page.locator('.post-content h2').first().getAttribute('id'),'notes');
    await page.screenshot({path:path.join(__dirname,'post-'+width+'.png')});
    await page.goto(origin+'/attachment/fixture.html');
    assert.equal(await page.locator('.attachment-media a[download]').innerText(),'Illustration');
    assert(await page.locator('.attachment-media img').evaluate(img => img.complete && img.naturalWidth > 0));
  }
  await context.close();
  const nojs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const plain = await nojs.newPage();
  await plain.goto(origin);
  await plain.locator('.galada-lead .content-link').focus();
  await plain.keyboard.press('Enter');
  await plain.waitForURL('**/post/hello.html');
  assert.equal(new URL(plain.url()).pathname,'/post/hello.html');
  await plain.goto(origin);
  await plain.locator('.galada-tools a[href="/tag/life"]').click();
  assert.equal(new URL(plain.url()).pathname,'/tag/life');
  await plain.goto(origin);
  await plain.locator('#galada-query').fill('library');
  await plain.locator('.galada-tools').getByRole('button',{name:'搜索'}).click();
  await plain.waitForURL('**/search.html?keyword=library');
  assert.match(await plain.locator('main').innerText(),/A small library/);
  await nojs.close();
  assert.deepEqual(browserErrors,[]);
  console.log('22 installed SQLite browser routes; dated list, search, pagination, home presentation, article markup and attachments verified');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  if (server) server.kill('SIGTERM');
  if (db) db.close();
  fs.rmSync(site,{recursive:true,force:true});
});
