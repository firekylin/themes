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

const name = 'hugo-corvus';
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
    '--site-title', 'A notebook for slow days', '--site-url', origin, '--admin-user', 'fixture-admin',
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
  }).install(fs.readFileSync(path.join(root, 'dist', name + '-0.1.0.zip')));
  db = new Database(path.join(site, 'data/firekylin.sqlite'));
  const option = db.prepare('INSERT INTO fk_options(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  option.run('theme', name);
  option.run('description', 'Small observations, old books, and web notes.');
  option.run('navigation', JSON.stringify([{label: '关于', url: '/page/about.html'}]));
  db.prepare('DELETE FROM fk_post').run();
  const seed = db.prepare('INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options) VALUES (1,?,3,?,? ,?,?,?,0,?,?,?,0,?)');
  const date = '2026-11-12 10:00:00';
  const row = (type, title, slug, isPublic = 1, options = {}) => seed.run(type, title, slug,
    '<p>An afternoon on the hillside, and some thoughts on good places to read.</p>',
    'An afternoon on the hillside', '<p><strong>Weeknotes</strong> from the hill and a long <em>autumn walk</em>.</p><h2>Field notes</h2><h3 id="found-anchor">Existing anchor</h3><h3>Field notes</h3><div id="metadata-anchor">An existing non-heading target</div><h3 id="metadata-anchor">Colliding heading</h3><h3 id="duplicate-anchor">First recorded heading</h3><h3 id="duplicate-anchor">Second recorded heading</h3><span id="cor-heading-1">Reserved generated spelling</span><p>A place to put <a href="/page/about.html" data-fixture-link>things that I want to remember</a>.</p><blockquote><p>A short quote.</p></blockquote><ul><li>First note</li></ul><pre><code>const notes = "keep writing";</code></pre><audio controls style="width:1280px"></audio><video controls width="1280" height="720"></video>', date, date, isPublic, JSON.stringify(options));
  row(0, 'Note: Letters from the mountains', 'letters');
  for (let i = 0; i < 11; i++) row(0, 'Note ' + (i + 1) + ': Small things worth remembering', 'note-' + i);
  row(0, 'PRIVATE_FIXTURE', 'private-fixture', 0);
  row(1, 'About this notebook', 'about');
  row(2, 'A photo', 'photo', 1, {attachment: {url: '/themes/' + name + '/res/fixture.svg', mime: 'image/svg+xml', name: 'Fixture'}});
  db.exec(`INSERT INTO fk_cate(name,pathname) VALUES ('Notes','notes');
INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE type=0;
INSERT INTO fk_tag(name,pathname) VALUES ('Life','life');
INSERT INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE type=0;`);
  const taxonomy = [
    ['cate', '分类·雪', '雪景'],
    ['tag', '标签·百分号', '进度%完成']
  ];
  for (const [kind, label, slug] of taxonomy) {
    const created = db.prepare(`INSERT INTO fk_${kind}(name,pathname) VALUES (?,?)`).run(label, slug);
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
    assert.doesNotMatch(html, /PRIVATE_FIXTURE|undefined/, route);
    if (route.startsWith('/attachment/')) assert.match(html, /download>Fixture<\/a>/);
  }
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
    console.log('Installed ZIP: eleven SQLite HTTP routes plus comment gating passed (browser skipped).');
    return;
  }
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox']});
  const context = await browser.newContext();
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
        assert.equal(await page.locator('.cor-flow .cor-item').count(), 10);
        assert(await page.getByRole('navigation', {name:'主导航'}).isVisible());
        assert(await page.getByRole('region',{name:'网站栏目'}).locator('a[href="/cate/notes"]').isVisible());
        assert.equal(await page.locator('.cor-split').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width===1440?2:1);
        const column = await page.locator('#main').evaluate(e => Math.round(e.getBoundingClientRect().width));
        if (width === 1440) assert(column >= 1070 && column <= 1260, 'desktop reading column: ' + column);
        else assert(column >= 300 && column <= width, 'usable and contained mobile reading column: ' + column);
        await page.screenshot({path: path.join(__dirname, 'home-' + width + '.png')});
      }
      if (route.startsWith('/post/')) {
        const outline=page.getByRole('navigation',{name:'本文目录'});
        assert.equal(await outline.getByRole('link',{name:'Existing anchor'}).getAttribute('href'),'#found-anchor');
        const destinations=await outline.getByRole('link',{name:'Field notes'}).evaluateAll(links=>links.map(a=>a.hash));
        assert.equal(destinations.length,2);assert.notEqual(destinations[0],destinations[1]);
        await outline.getByRole('link',{name:'Field notes'}).first().click();
        assert.equal(new URL(page.url()).hash,destinations[0]);
        const firstRecorded=outline.getByRole('link',{name:'First recorded heading'});
        const secondRecorded=outline.getByRole('link',{name:'Second recorded heading'});
        assert.equal(await firstRecorded.getAttribute('href'),'#duplicate-anchor');
        const secondFragment=await secondRecorded.getAttribute('href');
        assert.notEqual(secondFragment,'#duplicate-anchor');
        await secondRecorded.click();
        assert.equal(new URL(page.url()).hash,secondFragment);
        assert.equal(await page.locator(':target').textContent(),'Second recorded heading');
        assert.equal(await page.locator('div#metadata-anchor').textContent(),'An existing non-heading target');
        const collidingHeading=outline.getByRole('link',{name:'Colliding heading'});
        assert.notEqual(await collidingHeading.getAttribute('href'),'#metadata-anchor');
        await collidingHeading.click();
        assert.equal(await page.locator(':target').textContent(),'Colliding heading');
        assert.equal(await page.locator('#cor-heading-1').textContent(),'Reserved generated spelling');
        assert(await page.locator('.post-body pre').isVisible());
        assert(await page.locator('.post-body li').isVisible());
        assert.equal(await page.locator('[data-fixture-link]').evaluate(el=>getComputedStyle(el).textDecorationLine),'underline');
        assert.equal(await page.locator('.post-body blockquote').evaluate(el=>getComputedStyle(el).borderInlineStartWidth),'3px');
        assert(await page.locator('.post-body video').evaluate(el => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width+1));
        await page.screenshot({path: path.join(__dirname, 'post-' + width + '.png')});
      }
    }
  }
  await page.goto(origin + '/');
  const toggle = page.locator('[data-palette-toggle]');
  const light=await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
  await toggle.click();
  await page.waitForFunction(color=>getComputedStyle(document.body).backgroundColor!==color,light);
  await toggle.getAttribute('aria-pressed').then(value => assert.equal(value, 'true'));
  await page.goto(origin + '/archives');
  assert.equal(await page.locator('[data-palette-toggle]').getAttribute('aria-pressed'), 'true');
  for (const [kind, label, slug] of taxonomy) {
    await page.goto(origin + '/post/letters.html');
    const link = page.locator('.entry-tags').getByRole('link',{name:kind === 'tag' ? '#' + label : label, exact:true});
    assert.equal(await link.getAttribute('href'), '/' + kind + '/' + encodeURIComponent(slug));
    const [route] = await Promise.all([
      page.waitForNavigation(),
      link.click()
    ]);
    assert.equal(route.status(), 200);
    assert(await page.getByRole('heading',{name:'Note: Letters from the mountains'}).isVisible());
  }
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
