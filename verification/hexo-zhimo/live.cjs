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

const name = 'hexo-zhimo';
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
    '--site-title', 'ZhiMo Journal', '--site-url', origin, '--admin-user', 'fixture-admin',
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
  option.run('description', 'Observations from the notebook.');
  option.run('navigation', JSON.stringify([{label: '关于', url: '/page/about.html'}]));
  db.prepare('DELETE FROM fk_post').run();
  const seed = db.prepare('INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options) VALUES (1,?,3,?,? ,?,?,?,0,?,?,?,0,?)');
  const row = (type, title, slug, isPublic = 1, options = {}, date = '2025-11-12 10:00:00') => seed.run(type, title, slug,
    slug==='letters' ? '<p>An afternoon on the hillside, a pocket notebook full of old lines, and the long road back. A few details worth remembering before the last light goes out.</p>' :
      slug==='note-4' ? '<p>Tom &amp; Jerry &lt;b&gt; &#x1F3F8; &amp;lt; &nbsp;</p>' :
      slug==='locked' ? '<p>LOCKED_SUMMARY_FIXTURE</p>' :
      '<p>An afternoon on the hillside, and some thoughts on good places to read.</p>',
    'An afternoon on the hillside', '<div class="toc"><ol><li><a href="#field-notes">Field notes</a></li></ol></div><p><strong>Weeknotes</strong> from the hill and a long <em>autumn walk</em>.</p><h2 id="field-notes">Field notes</h2><p>A place to put <a href="/page/about.html" data-fixture-link>things that I want to remember</a>.</p><blockquote><p>A short quote.</p></blockquote><ul><li>First note</li></ul><pre><code>const notes = "keep writing";</code></pre><audio controls style="width:1280px"></audio><iframe width="1280" height="240" title="Embedded fixture"></iframe><video controls width="1280" height="720" preload="metadata" src="/themes/hexo-zhimo/res/fixture.webm"></video>', date, date, isPublic, JSON.stringify(options));
  row(0, 'Note: Letters from the mountains', 'letters', 1, {featuredImage:'/themes/' + name + '/res/fixture.svg'}, '2025-11-29 10:00:00');
  for (let i = 0; i < 11; i++) row(0, ['The text editor on the old desk','Small things worth remembering','Fifteen minutes of quiet','A working collection of bookmarks','The return of the floppy disk','Notes from the train','Pages from an empty notebook','A little afternoon light','A film in black and white','How to take better notes','The last day of summer'][i] + ' · Note ' + (i + 1), 'note-' + i, 1, {}, '2025-11-' + String(9 + i).padStart(2, '0') + ' 10:00:00');
  row(0, 'PRIVATE_FIXTURE', 'private-fixture', 0);
  row(0, 'LOCKED_TITLE_FIXTURE', 'locked', 1, {
    postPasswordHash: 'not-used-for-GET', featuredImage: '/LOCKED_MEDIA_FIXTURE.svg'
  }, '2025-11-15 18:00:00');
  row(1, 'About this notebook', 'about');
  row(2, 'A photo', 'photo', 1, {attachment: {url: '/themes/' + name + '/res/fixture.svg', mime: 'image/svg+xml', name: 'Fixture'}});
  db.exec(`INSERT INTO fk_cate(name,pathname) VALUES ('Notes','notes');
INSERT INTO fk_cate(name,pathname) VALUES ('Desk journal','desk');
INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE type=0 AND pathname NOT IN ('note-8','note-9','note-10');
INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='desk') FROM fk_post WHERE type=0 AND pathname IN ('note-9','note-10');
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
  const childSlug = '雪%进度';
  const child = db.prepare("INSERT INTO fk_cate(name,pathname,pid) VALUES (?, ?, (SELECT id FROM fk_cate WHERE pathname='notes'))").run('子分类·雪%',childSlug).lastInsertRowid;
  db.prepare("INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,? FROM fk_post WHERE pathname='letters'").run(child);
  fs.writeFileSync(path.join(site, 'themes', name, 'res/fixture.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#9caeb1"/><stop offset="1" stop-color="#e9c69a"/></linearGradient></defs><rect width="480" height="270" fill="url(#g)"/><circle cx="346" cy="79" r="24" fill="#fff1bf"/><path fill="#677e86" d="M0 176l111-81 82 49 81-73 88 90 50-32 68 47v94H0Z"/><path fill="#e9e0cf" d="m185 150 89-79 68 69-47-28-19 10-22-13z"/><path fill="#4d666f" d="M0 208l102-28 88 33 177-40 113 28v69H0Z"/><path fill="#374f54" d="M0 235l47-11 115 17 114-13 91 11 113-28v59H0Z"/></svg>');
  // Generated solid-color VP8, 320×180; keep the fixture self-contained for CI.
  fs.writeFileSync(path.join(site, 'themes', name, 'res/fixture.webm'), Buffer.from(
    'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEkTbuMU6uEHFO7a1OsggJH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvJrgEAAAAAAABA14EBc8WIYD9y1IL/2jecgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4Q7msoA4JGwggFAuoG0moECVbCEVbmBARJUw2f7c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEwM3Nz1mPAi2PFiGA/ctSC/9o3Z8ihRaOHRU5DT0RFUkSHlExhdmM2MS4xOS4xMDEgbGlidnB4Z8ihRaOIRFVSQVRJT05Eh5MwMDowMDowMS4wMDAwMDAwMDAAH0O2dUCd54EAo0CXgQAAgBAPAJ0BKkABtAAARwiFhYiZhIgCAgJ08jo6tL7XtzZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZOcPZObwD++eb8jDRr/82B/7ef+CPLQBxTu2uRu4+zgQC3iveBAfGCAaTwgQM=', 'base64'));
  let errors = '';
  server = spawn(process.execPath, [path.join(core, 'bin/firekylin.js')], {cwd: site, stdio: ['ignore', 'ignore', 'pipe']});
  server.stderr.on('data', chunk => {errors += chunk;});
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i === 119) throw new Error('Fixture startup failed: ' + errors);
    await delay(150);
  }
  const archiveTitles = new Map([['/cate/notes', 'Notes'], ['/tag/life', 'Life']]);
  for (const route of paths) {
    const response = await fetch(origin + route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /<main[^>]*\bid="main"/, route);
    assert.doesNotMatch(html, /PRIVATE_FIXTURE|LOCKED_TITLE_FIXTURE|LOCKED_MEDIA_FIXTURE|LOCKED_SUMMARY_FIXTURE|undefined/, route);
    if (archiveTitles.has(route)) {
      assert(!html.includes('class="zhimo-cover"'), route + ' has homepage cover');
      assert(html.includes('<h1 class="collection-title">' + archiveTitles.get(route) + '</h1>'), route + ' has its own page title');
    }
    if (route.startsWith('/attachment/')) assert.match(html, /download>Fixture<\/a>/);
  }
  const home = await (await fetch(origin + '/')).text();
  assert.match(home,/class="zhimo-cover"/);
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
      if (archiveTitles.has(route)) {
        assert.equal(await page.locator('.zhimo-cover').count(), 0, route);
        assert(await page.getByRole('heading', {level: 1, name: archiveTitles.get(route), exact: true}).isVisible(), route);
      }
      if (route === '/') {
        const list = page.locator('.post-list');
        assert.equal(await list.locator('li').count(),10);
        const menu = page.getByRole('navigation',{name:'主导航'});
        assert(await menu.getByRole('link',{name:'关于'}).isVisible());
        assert(await menu.getByRole('link',{name:'搜索'}).isVisible());
        const mast=page.locator('.site-header');
        assert.equal(await mast.locator('.site-title').evaluate(el=>getComputedStyle(el).fontWeight),'750');
        const hero=page.locator('.zhimo-cover');
        assert(await hero.getByText('Observations from the notebook.',{exact:true}).isVisible());
        const paper=await hero.locator('.zhimo-copy').boundingBox();
        const terminal=await hero.locator('.zhimo-ledger').boundingBox();
        assert(width===1440 ? terminal.x>=paper.x+paper.width-1 : terminal.y>=paper.y+paper.height-1);
        assert(await hero.locator('.zhimo-ledger').getByRole('link',{name:'Note: Letters from the mountains',exact:true}).isVisible());
        assert(await hero.locator('.zhimo-ledger').getByText('13',{exact:true}).isVisible());
        const main=await page.locator('#main').boundingBox();
        assert(main.width<=1440);
        const firstRow=list.locator('.entry-item').first();
        const dateBox=await firstRow.locator('time').boundingBox();
        const titleBox=await firstRow.locator('.post-name').boundingBox();
        assert(dateBox.y>=titleBox.y+titleBox.height-1);
        assert(Math.abs(dateBox.x-titleBox.x)<2);
        assert.equal(await hero.locator('.zhimo-ledger').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(249, 246, 239)');
        await page.emulateMedia({colorScheme:'dark'});
        assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(23, 19, 16)');
        await page.emulateMedia({colorScheme:'light'});
        assert(await list.locator('.description').getByText('Tom & Jerry <b> 🏸 &lt;', {exact:false}).isVisible());
        assert.equal(await list.locator('.description b').count(),0);
        assert.equal(await page.locator('.site-footer a').last().getAttribute('href'),'https://github.com/ADabbler/hexo-theme-zhimo');
        const first = list.getByRole('link',{name:/Note: Letters from the mountains/});
        await first.focus();
        assert(await first.evaluate(el=>el.matches(':focus-visible')));
        const [nav] = await Promise.all([page.waitForNavigation(),page.keyboard.press('Enter')]);
        assert.equal(nav.status(),200);
        assert(await page.getByRole('heading',{name:'Note: Letters from the mountains'}).isVisible());
        await page.goto(origin + '/');
        const next = page.locator('a[rel=next]');
        const [later] = await Promise.all([page.waitForNavigation(),next.click()]);
        assert.equal(later.status(),200);
        assert.equal(new URL(page.url()).searchParams.get('page'),'2');
        assert(await page.getByRole('heading',{name:'文章索引',exact:true}).isVisible());
        assert(await page.locator('a[rel=prev]').isVisible());
        await page.goto(origin + '/');
        await page.mouse.move(2, 2);
        await page.screenshot({path: path.join(__dirname, 'home-' + width + '.png')});
      }
      if (route === '/categories') {
        const childLink = page.getByRole('link',{name:'子分类·雪%',exact:true});
        assert.equal(await childLink.getAttribute('href'),'/cate/'+encodeURIComponent(childSlug));
        const [childPage] = await Promise.all([page.waitForNavigation(),childLink.click()]);
        assert.equal(childPage.status(),200);
        assert(await page.locator('.post-list .post-name a[href="/post/letters.html"]').isVisible());
      }
      if (route === '/archives') {
        assert(await page.locator('.archive-list').getByRole('heading',{name:'2025',exact:true}).isVisible());
        assert(await page.locator('.archive-list').getByRole('link',{name:'Note: Letters from the mountains',exact:true}).isVisible());
      }
      if (route.startsWith('/post/')) {
        assert(await page.locator('.post-body pre').isVisible());
        assert.equal(await page.locator('.entry-header time').textContent(),'2025-11-29');
        assert(await page.getByText('First note',{exact:true}).isVisible());
        const details=page.locator('.entry-meta');
        const detailBox=await details.boundingBox();
        const titleBox=await page.locator('.entry-header h1').boundingBox();
        assert(detailBox.y>=titleBox.y+titleBox.height);
        assert(await page.locator('.hentry').getByRole('heading',{name:'Note: Letters from the mountains',exact:true}).isVisible());
        assert.equal(await page.locator('.post-body blockquote').evaluate(el=>getComputedStyle(el).borderLeftWidth),'2px');
        assert((await page.locator('.post-body').boundingBox()).width <= 1060);
        for(const selector of ['.post-body video','.post-body audio','.post-body iframe']){
          assert(await page.locator(selector).evaluate(el => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width+1));
        }
        await page.waitForFunction(() => document.querySelector('.post-body video')?.readyState >= 1, null, {timeout:8000});
        const video = await page.locator('.post-body video').evaluate(el => {
          const {width, height} = el.getBoundingClientRect();
          return {width, height, naturalWidth:el.videoWidth, naturalHeight:el.videoHeight};
        });
        assert.deepEqual([video.naturalWidth, video.naturalHeight], [320, 180]);
        assert(video.width > 0 && video.width < 1280);
        assert(Math.abs(video.height - video.width * video.naturalHeight / video.naturalWidth) <= 1,
          `video at viewport ${width}: ${video.width} × ${video.height} must preserve its 16:9 aspect ratio`);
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
    assert(await page.locator('.post-list').getByRole('link',{name:/Note: Letters from the mountains/}).isVisible());
  }
  await page.goto(origin + '/');
  const command=page.getByRole('search',{name:'封面搜索'}).getByRole('textbox',{name:'站内检索'});
  await command.fill('Letters');
  const [fromHero]=await Promise.all([page.waitForNavigation(),command.press('Enter')]);
  assert.equal(fromHero.status(),200);
  assert.equal(new URL(page.url()).searchParams.get('keyword'),'Letters');
  await page.goto(origin + '/search.html');
  await page.getByRole('textbox',{name:'关键词'}).fill('Letters');
  const [searchResult]=await Promise.all([page.waitForNavigation(),page.getByRole('button',{name:'搜索'}).click()]);
  assert.equal(searchResult.status(),200);
  assert.equal(new URL(page.url()).searchParams.get('keyword'),'Letters');
  assert(await page.locator('.post-list').getByRole('link',{name:/Note: Letters from the mountains/}).isVisible());
  assert.deepEqual(faults, []);
  if (process.env.CAPTURE_MARKETPLACE_SCREENSHOT === '1') fs.copyFileSync(path.join(__dirname, 'home-1440.png'), path.join(root, 'packages', name, 'screenshot.png'));
  console.log('Installed ZIP:', paths.length * 2, 'browser routes with no overflow, console or network failures.');
}
run().catch(error => {console.error(error);process.exitCode=1;}).finally(async () => {
  if(browser) await browser.close();
  if(server) {server.kill('SIGTERM');await delay(300);}
  if(db) db.close();
  fs.rmSync(site,{recursive:true,force:true});
});
