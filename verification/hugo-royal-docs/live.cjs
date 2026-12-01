'use strict';

const assert = require('node:assert/strict');
const {execFileSync, spawn} = require('node:child_process');
const {randomBytes} = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const {createRequire} = require('node:module');
const os = require('node:os');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');

const name = 'hugo-royal-docs';
const root = path.resolve(__dirname, '../..');
const core = process.env.FIREKYLIN_CHECKOUT;
if (!core) throw new Error('Set FIREKYLIN_CHECKOUT to a Firekylin checkout with dependencies installed.');
const coreRequire = createRequire(path.join(core, 'package.json'));
const Database = createRequire(coreRequire.resolve('think-model-sqlite'))('better-sqlite3');
const site = fs.mkdtempSync(path.join(os.tmpdir(), name + '-site-'));
const paths = ['/', '/?page=2', '/post/letters.html', '/page/about.html', '/attachment/photo.html',
  '/archives', '/categories', '/tags', '/cate/notes', '/tag/life', '/search.html?keyword=Note'];
let server, browser, db;
async function run() {
  const bind = http.createServer();
  await new Promise(resolve => bind.listen(0, '127.0.0.1', resolve));
  const port = bind.address().port;
  await new Promise(resolve => bind.close(resolve));
  const origin = 'http://127.0.0.1:' + port;
  await require(path.join(core, 'lib/cli')).run([
    'new', site, '--db-type', 'sqlite', '--db-path', 'data/firekylin.sqlite',
    '--site-title', 'Royal Docs', '--site-url', origin, '--admin-user', 'fixture-admin',
    '--admin-password', randomBytes(24).toString('hex'), '--admin-email', 'fixture@example.invalid',
    '--non-interactive', '--skip-install'
  ]);
  const configPath = path.join(site, 'firekylin.config.js');
  const config = require(configPath);
  config.server = {host: '127.0.0.1', port, proxy: false};
  fs.writeFileSync(configPath, 'module.exports=' + JSON.stringify(config));
  execFileSync('python3', ['-c', `import importlib.util,pathlib
r=pathlib.Path(${JSON.stringify(root)})
s=importlib.util.spec_from_file_location('builder',r/'scripts/build-registry.py')
m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
t=r/'packages'/${JSON.stringify(name)}
m.build_theme(t,r,m.theme_files(t))`]);
  const {ThemeInstaller} = coreRequire('./src/service/theme-installer');
  await new ThemeInstaller({
    themesPath: path.join(site, 'themes'), backupPath: path.join(site, 'backups'),
    firekylinVersion: coreRequire('./package.json').version
  }).install(fs.readFileSync(path.join(root, 'dist', name + '-' + require(path.join(root, 'packages', name, 'package.json')).version + '.zip')));
  db = new Database(path.join(site, 'data/firekylin.sqlite'));
  const option = db.prepare('INSERT INTO fk_options(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  option.run('theme', name);
  option.run('description', 'Small observations, old books, and web notes.');
  option.run('navigation', JSON.stringify([{label: '关于', url: '/page/about.html'}]));
  db.prepare('DELETE FROM fk_post').run();
  const seed = db.prepare('INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options) VALUES (1,?,3,?,? ,?,?,?,0,?,?,?,0,?)');
  const row = (type, title, slug, isPublic = 1, options = {}, date = '2025-11-12 10:00:00') => seed.run(type, title, slug,
    slug==='letters' ? '<p>Tom &amp; Jerry &lt;b&gt; &#x1F3F8; &amp;lt; &nbsp;</p>' :
      slug==='locked' ? '<p>LOCKED_SUMMARY_FIXTURE</p>' :
      '<p>An afternoon on the hillside, and some thoughts on good places to read.</p>',
    'An afternoon on the hillside', '<p><strong>Weeknotes</strong> from the hill and a long <em>autumn walk</em>.</p><h2 id="field-notes">Field notes</h2><h3 id="中文.50%">中文.50%</h3><h4 id="mark&amp;notes">Mark &amp; notes</h4><p>A place to put <a href="/page/about.html" data-fixture-link>things that I want to remember</a>.</p><blockquote><p>A short quote.</p></blockquote><ul><li>First note</li></ul><pre><code>const notes = "keep writing";</code></pre><audio controls style="width:1280px"></audio><iframe width="1280" height="240" title="Embedded fixture"></iframe><video controls width="1280" height="720"></video>', date, date, isPublic, JSON.stringify(options));
  row(0, 'Note: Letters from the mountains', 'letters', 1, {}, '2025-11-29 10:00:00');
  db.prepare("UPDATE fk_post SET update_time='2025-12-01 10:00:00' WHERE pathname='letters'").run();
  for (let i = 0; i < 11; i++) row(0, ['The text editor on the old desk','Small things worth remembering','Fifteen minutes of quiet','A working collection of bookmarks','The return of the floppy disk','Notes from the train','Pages from an empty notebook','A little afternoon light','A film in black and white','How to take better notes','The last day of summer'][i] + ' · Note ' + (i + 1), 'note-' + i, 1, {}, '2025-11-' + String(9 + i).padStart(2, '0') + ' 10:00:00');
  row(0, 'PRIVATE_FIXTURE', 'private-fixture', 0);
  row(0, 'LOCKED_TITLE_FIXTURE', 'locked', 1, {
    postPasswordHash: 'not-used-for-GET', featuredImage: '/LOCKED_MEDIA_FIXTURE.svg'
  }, '2025-11-15 18:00:00');
  row(1, 'About this notebook', 'about');
  row(2, 'A photo', 'photo', 1, {attachment: {url: '/themes/' + name + '/res/fixture.svg', mime: 'image/svg+xml', name: 'Fixture'}});
  db.exec(`INSERT INTO fk_cate(name,pathname) VALUES ('Notes','notes');
INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE type=0;
INSERT INTO fk_tag(name,pathname) VALUES ('Life','life');
INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE type=0;`);
  const taxonomy = [
    ['cate', '分类·雪', '雪景%子类'],
    ['tag', '标签·百分号', '进度%完成']
  ];
  for (const [kind, label, slug] of taxonomy) {
    const created = db.prepare(`INSERT INTO fk_${kind}(name,pathname) VALUES (?,?)`).run(label, slug);
    if (kind === 'cate') db.prepare("UPDATE fk_cate SET pid=(SELECT id FROM fk_cate WHERE pathname='notes') WHERE id=?").run(created.lastInsertRowid);
    db.prepare(`INSERT INTO fk_post_${kind}(post_id,${kind}_id) SELECT id,? FROM fk_post WHERE pathname=?`).run(created.lastInsertRowid, 'letters');
  }
  fs.writeFileSync(path.join(site, 'themes', name, 'res/fixture.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><rect width="480" height="270" fill="#ddebe5"/><path d="M0 270L210 55L480 270Z" fill="#668c89"/></svg>');
  let errors = '';
  server = spawn(process.execPath, [path.join(core, 'bin/firekylin.js')], {cwd: site, stdio: ['ignore', 'ignore', 'pipe']});
  server.stderr.on('data', chunk => {errors += chunk;});
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i === 119) throw new Error('Fixture startup failed: ' + errors);
    await delay(150);
  }
  for (const route of paths) {
    const response = await fetch(origin + route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /<main[^>]*\bid="main"/, route);
    assert.doesNotMatch(html, /PRIVATE_FIXTURE|LOCKED_TITLE_FIXTURE|LOCKED_MEDIA_FIXTURE|LOCKED_SUMMARY_FIXTURE|undefined/, route);
    if (route.startsWith('/attachment/')) assert.match(html, /download>Fixture<\/a>/);
  }
  const home = await (await fetch(origin + '/')).text();
  assert.match(home,/此内容被密码保护/);
  const locked = await fetch(origin + '/post/locked.html');
  assert.equal(locked.status,200);
  const lockedHtml = await locked.text();
  assert.match(lockedHtml,/name="protectPassword"/);
  assert.doesNotMatch(lockedHtml,/LOCKED_TITLE_FIXTURE|LOCKED_MEDIA_FIXTURE|LOCKED_SUMMARY_FIXTURE|data-comment-config/);
  const article = await (await fetch(origin + '/post/letters.html')).text();
  for (const [kind, label, slug] of taxonomy) {
    const target = '/' + kind + '/' + encodeURIComponent(slug);
    assert(article.includes('href="' + target + '"'), 'native taxonomy href: ' + target);
    const archive = await fetch(origin + target);
    assert.equal(archive.status, 200, target);
    const archiveHtml = await archive.text();
    assert(archiveHtml.includes(label), 'matched taxonomy label: ' + label);
    assert(archiveHtml.includes('Letters from the mountains'), 'linked article: ' + target);
  }
  db.prepare("UPDATE fk_post SET allow_comment=1 WHERE pathname='letters'").run();
  assert.match(await (await fetch(origin + '/post/letters.html')).text(), /data-comment-config/);
  db.prepare("UPDATE fk_post SET allow_comment=0 WHERE pathname='letters'").run();
  assert.doesNotMatch(await (await fetch(origin + '/post/letters.html')).text(), /data-comment-config/);
  if (process.env.HTTP_ONLY === '1') {
    console.log('Installed ZIP: twelve SQLite HTTP routes plus native taxonomy and comment gating passed (browser skipped).');
    return;
  }
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox']});
  const context = await browser.newContext({javaScriptEnabled:false, colorScheme: 'light'});
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('response', response => { if (response.status() >= 400) faults.push(response.url()); });
  await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  for (const width of [1440, 390]) {
    await page.setViewportSize({width, height: 900});
    for (const route of paths) {
      assert.equal((await page.goto(origin + route)).status(), 200, route);
      assert.equal(await page.locator('#main').count(), 1, route);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ' overflow');
      if (route === '/') {
        const list = page.locator('.date-ledger');
        assert.equal(await list.locator('li').count(),10);
        assert(await page.locator('.wordmark').isVisible());
        assert(await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'关于'}).isVisible());
        assert.equal(await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'RSS'}).getAttribute('href'),'/rss.xml');
        assert(await list.locator('.entry-excerpt').first().getByText('Tom & Jerry <b> 🏸 &lt;', {exact:false}).isVisible());
        assert.equal(await list.locator('.entry-excerpt b').count(),0);
        assert.equal(await list.locator('time').first().getAttribute('datetime'),'2025-11-29');
        assert.equal(await list.locator('.panel-title').count(),10);
        assert.equal(await page.getByRole('navigation',{name:'站点目录'}).isVisible(), width > 800);
        assert.equal(await page.locator('footer a').first().getAttribute('href'),'https://github.com/Princesseuh/hugo-royal-theme/tree/baafd1d247902c76dd5d8773fb66fe6a98ac70fa');
        const first = list.getByRole('link').first();
        await first.focus();
        assert(await first.evaluate(el=>el.matches(':focus-visible')));
        const [nav] = await Promise.all([page.waitForNavigation(),first.click()]);
        assert.equal(nav.status(),200);
        assert(await page.getByRole('heading',{name:'Note: Letters from the mountains'}).isVisible());
        await page.goto(origin + '/');
        const next = page.locator('a[rel=next]');
        const [later] = await Promise.all([page.waitForNavigation(),next.click()]);
        assert.equal(later.status(),200);
        assert.equal(new URL(page.url()).searchParams.get('page'),'2');
        assert(await page.locator('a[rel=prev]').isVisible());
        await page.goto(origin + '/');
        await page.mouse.move(0, 0);
        await page.screenshot({path: path.join(__dirname, 'home-' + width + '.png')});
      }
      if (route.startsWith('/post/')) {
        assert(await page.locator('.post-body pre').isVisible());
        const toc = page.getByRole('navigation',{name:'本文目录'});
        for (const [id, label] of [['field-notes','Field notes'],['中文.50%','中文.50%'],['mark&notes','Mark & notes']]) {
          const link = toc.getByRole('link',{name:label,exact:true});
          const expected = '#' + encodeURIComponent(id);
          assert.equal(await link.getAttribute('href'), expected);
          const here = new URL(page.url());
          await link.click();
          const destination = new URL(page.url());
          assert.equal(destination.origin, here.origin);
          assert.equal(destination.pathname, here.pathname);
          assert.equal(destination.hash, expected);
          assert.equal(await page.evaluate(value => document.querySelector(':target') === document.getElementById(value), id), true);
        }
        assert(await page.locator('.post-body li').isVisible());
        assert.equal(await page.locator('[data-fixture-link]').evaluate(el=>getComputedStyle(el).textDecorationLine),'underline');
        assert.equal(await page.locator('.post-body blockquote').evaluate(el=>getComputedStyle(el).borderInlineStartWidth),'3px');
        for(const selector of ['.post-body video','.post-body audio','.post-body iframe']){
          assert(await page.locator(selector).evaluate(el => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width+1));
        }
        await page.screenshot({path: path.join(__dirname, 'post-' + width + '.png')});
      }
    }
  }
  for (const [kind, label, slug] of taxonomy) {
    await page.goto(origin + '/post/letters.html');
    const link = page.locator('.entry-tags').getByRole('link',{name:kind === 'tag' ? '#' + label : label, exact:true});
    assert.equal(await link.getAttribute('href'), '/' + kind + '/' + encodeURIComponent(slug));
    const [route] = await Promise.all([
      page.waitForNavigation(),
      link.click()
    ]);
    assert.equal(route.status(), 200);
    assert(await page.locator('.date-ledger').getByRole('link',{name:'Note: Letters from the mountains'}).isVisible());
  }
  await page.emulateMedia({colorScheme:'dark'});
  assert.equal((await page.goto(origin+'/')).status(),200);
  assert.equal(await page.locator('.edition-banner').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(31, 36, 40)');
  assert(await page.locator('.date-ledger .entry-title').first().isVisible());
  assert.deepEqual(faults, []);
  fs.copyFileSync(path.join(__dirname, 'home-1440.png'), path.join(root, 'packages', name, 'screenshot.png'));
  console.log('Installed ZIP:', paths.length * 2, 'browser routes with no overflow, console or network failures.');
}
run().catch(error => {console.error(error);process.exitCode=1;}).finally(async () => {
  if(browser) await browser.close();
  if(server) {server.kill('SIGTERM');await delay(300);}
  if(db) db.close();
  fs.rmSync(site,{recursive:true,force:true});
});


