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

const theme = 'jekyll-slate-simple';
const repository = path.resolve(__dirname, '../..');
const core = process.env.FIREKYLIN_CHECKOUT;
if (!core) throw Error('Set FIREKYLIN_CHECKOUT');
const port = Number(process.env.JEKYLL_SLATE_SIMPLE_TEST_PORT || 8995);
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
    '--site-title', 'Slate+Simple', '--site-url', origin, '--admin-user', 'fixture-admin',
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
  set('description','Essays, notes, and field observations.');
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
  const poster = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#315fd5"/></svg>');
  db.prepare('UPDATE fk_post SET content = content || ? WHERE pathname = ?').run(
    '<video id="wide-video" width="1280" height="720" controls poster="' + poster + '"></video>' +
    '<audio id="wide-audio" style="width:1280px" controls></audio>' +
    '<iframe id="wide-frame" width="1280" height="240" title="Embedded fixture"></iframe>',
    'hello');
  db.prepare('UPDATE fk_post SET options = ? WHERE pathname = ?').run(
    JSON.stringify({featuredImage:'/themes/' + theme + '/res/fixture.svg'}),'hello');
  const salt=Buffer.from('fixed-test-salt');
  const hash=crypto.scryptSync('fixture-only-password',salt,32).toString('base64url');
  add('Locked marker hidden', 'locked', {date:'2026-10-01 12:00:00',
    content:'<p>Locked body hidden</p>', options:JSON.stringify({featuredImage:'/not-public.svg',postPasswordHash:
      ['scrypt',salt.toString('base64url'),hash].join('$')})});
  add('About the notebook','about',{type:1});
  add('Hidden Fixture','private',{public:0});
  add('Unpublished Fixture','draft',{status:0});
  add('Illustration attachment','fixture',{type:2,options:JSON.stringify({
    attachment:{url:'/themes/' + theme + '/res/fixture.svg',mime:'image/svg+xml',name:'Illustration'}
  })});
  fs.writeFileSync(path.join(site,'themes',theme,'res','fixture.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#a1c0c2"/><stop offset="1" stop-color="#ceb5b1"/></linearGradient></defs><rect width="800" height="420" fill="url(#a)"/><circle cx="625" cy="110" r="39" fill="#f5d6c2"/><path d="M0 329 164 186 261 257 443 126 668 291 800 229V420H0Z" fill="#566d78"/><path d="M0 371 183 319 312 351 568 266 800 323V420H0Z" fill="#303e4b"/></svg>');
  db.exec(`
    INSERT INTO fk_cate(name,pathname) VALUES ('随笔','notes');
    INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE pathname='hello';
    INSERT INTO fk_tag(name,pathname) VALUES ('生活','life');
    INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE pathname='hello';
  `);
  server = spawn(process.execPath,[path.join(core,'bin/firekylin.js')],{cwd:site,stdio:['ignore','ignore','pipe']});
  let errors = '';
  server.stderr.on('data', chunk => {errors += chunk;});
  for (let i = 0; ; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i >= 149) throw Error('Site startup failed: ' + errors);
    await new Promise(resolve => setTimeout(resolve,200));
  }
  if (process.env.JEKYLL_SLATE_SIMPLE_HTTP_ONLY === '1') {
    for (const route of ['/','/?page=2','/post/hello.html','/page/about.html','/attachment/fixture.html','/archives','/categories','/tags','/tag/life','/cate/notes','/search.html?keyword=library']) {
      const response = await fetch(origin+route);
      assert.equal(response.status,200,route);
      const html = await response.text();
      assert.match(html,/<main id="main">/);
      assert.doesNotMatch(html,/Hidden Fixture|Unpublished Fixture|Locked marker hidden|Locked body hidden|undefined/,route);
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
      assert.equal(response.status(),200,route);
      assert.equal(await page.locator('main').count(),1,route);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'Viewport overflow: ' + route);
      assert.doesNotMatch(await page.locator('main').innerText(),/Hidden Fixture|Unpublished Fixture|Locked marker hidden|Locked body hidden|undefined/,route);
    }
    await page.goto(origin);
    assert.equal(await page.locator('.title-list').count(),4);
    assert.equal(await page.locator('.slate-panel').count(),4);
    const first=page.locator('.slate-panel').first();
    assert(await first.locator('img.panel-cover').evaluate(img=>img.complete&&img.naturalWidth>0));
    assert.equal(await page.locator('.slate-panel .panel-fallback').count(),3);
    const photo = await first.locator('.panel-cover').boundingBox(), card = await first.locator('.panel-copy').boundingBox();
    assert.ok(photo.y + photo.height <= card.y + 1 && Math.abs(photo.width-card.width)<1);
    await page.goto(origin);
    assert.equal(await page.locator('.title-list time').first().innerText(),'2026-10-28');
    await page.screenshot({path:path.join(__dirname,'home-'+width+'.png')});
    await page.locator('a[rel=next]').click();
    await page.waitForURL('**/?page=2');
    assert.equal(await page.locator('.title-list').count(),3);
    assert.match(await page.locator('main').innerText(),/此内容被密码保护/);
    assert.equal(await page.locator('img[src="/not-public.svg"]').count(),0);
    await page.goto(origin+'/post/locked.html');
    assert(await page.locator('.post-password-form input[type=password]').isVisible());
    assert.doesNotMatch(await page.locator('main').innerText(),/Locked marker hidden|Locked body hidden/);
    await page.goto(origin+'/post/hello.html');
    assert.equal(await page.locator('.post-header h1').innerText(),'笔记本里的小事');
    assert.equal(await page.locator('.post-content h2').first().getAttribute('id'),'notes');
    if (width === 390) {
      const column = await page.locator('.post-content').boundingBox();
      for (const id of ['wide-video', 'wide-audio', 'wide-frame']) {
        const media = await page.locator('#' + id).boundingBox();
        assert.ok(media.width <= column.width + 1, id + ' exceeds the article width');
        if (id === 'wide-video') assert.ok(Math.abs(media.width / media.height - 16 / 9) < 0.02);
      }
    }
    await page.screenshot({path:path.join(__dirname,'post-'+width+'.png')});
    await page.goto(origin+'/attachment/fixture.html');
    assert.equal(await page.locator('.attachment-media a[download]').innerText(),'Illustration');
    assert(await page.locator('.attachment-media img').evaluate(img => img.complete && img.naturalWidth > 0));
  }
  await context.close();
  const nojs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const plain = await nojs.newPage();
  await plain.goto(origin);
  await plain.locator('.masthead a[href="/search.html"]').click();
  await plain.locator('#keyword').fill('library');
  await plain.getByRole('button',{name:'搜索'}).click();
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
