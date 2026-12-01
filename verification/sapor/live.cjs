'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { setTimeout: wait } = require('node:timers/promises');

const slug = path.basename(__dirname);
const root = path.resolve(__dirname, '../..');
const core = process.env.FIREKYLIN_CHECKOUT;
if (!core) throw Error('Set FIREKYLIN_CHECKOUT');
const cr = createRequire(path.join(core, 'package.json'));
const adapterRequire = createRequire(cr.resolve('think-model-sqlite'));
const Database = adapterRequire('better-sqlite3');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const pkg = require(path.join(root, 'packages', slug, 'package.json'));

async function openPort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => listener.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return port;
}

async function verify() {
  const port = await openPort();
  const origin = 'http://127.0.0.1:' + port;
  const site = fs.mkdtempSync(path.join(os.tmpdir(), slug + '-site-'));
  let db, server, browser;
  try {
    await require(path.join(core, 'lib/cli')).run([
      'new', site, '--db-type', 'sqlite', '--db-path', 'data/firekylin.sqlite',
      '--site-title', '纸上时光', '--site-url', origin, '--admin-user', 'fixture-admin',
      '--admin-password', crypto.randomBytes(24).toString('hex'), '--admin-email',
      'fixture@example.invalid', '--non-interactive', '--skip-install',
    ]);
    const configFile = path.join(site, 'firekylin.config.js');
    const config = require(configFile);
    config.server = { host: '127.0.0.1', port, proxy: false };
    fs.writeFileSync(configFile, 'module.exports = ' + JSON.stringify(config));
    const python = [
      'import importlib.util,pathlib',
      'r=pathlib.Path(' + JSON.stringify(root) + ')',
      "s=importlib.util.spec_from_file_location('builder',r/'scripts/build-registry.py')",
      'm=importlib.util.module_from_spec(s);s.loader.exec_module(m)',
      "t=r/'packages'/" + JSON.stringify(slug),
      'm.build_theme(t,r,m.theme_files(t))',
    ].join('\n');
    execFileSync('python3', ['-c', python]);
    const { ThemeInstaller } = require(path.join(core, 'src/service/theme-installer'));
    const installer = new ThemeInstaller({
      themesPath: path.join(site, 'themes'), backupPath: path.join(site, 'backups'),
      firekylinVersion: cr('./package.json').version,
    });
    await installer.install(fs.readFileSync(path.join(root, 'dist', slug + '-' + pkg.version + '.zip')));
    for(const f of ['LICENSE','NOTICE.md','README.md']) {
      assert.equal(fs.readFileSync(path.join(site,'themes',slug,f),'utf8'),fs.readFileSync(path.join(root,'packages',slug,f),'utf8'));
    }
    db = new Database(path.join(site, 'data/firekylin.sqlite'));
    const option = db.prepare('INSERT INTO fk_options (key,value) VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value = excluded.value');
    option.run('theme', slug);
    option.run('description', 'Notes on a slower life · 记录生活，分享想法');
    option.run('postsListSize', '4');
    option.run('navigation', JSON.stringify([{ url: '/page/about.html', label: '关于' }]));
    db.exec('DELETE FROM fk_post_cate; DELETE FROM fk_post_tag; DELETE FROM fk_post;');
    const insert = db.prepare('INSERT INTO fk_post (user_id,type,status,title,pathname,summary,markdown_content,content,allow_comment,create_time,update_time,is_public,comment_num,options) VALUES (1,?,3,?,?,?,?,?,0,?,?,1,0,?)');
    const titles = [
      'A quiet place for words · 山间来信',
      'Letters from the hillside',
      'The city after the rain',
      'Learning to observe the small things',
      '一封写给春天的信',
      'Five minutes before sunset',
    ];
    fs.copyFileSync(path.join(__dirname, 'fixture.webm'), path.join(site, 'themes', slug, 'res', 'fixture.webm'));
    const prose = '<p>Here are a few notes about places, seasons and the things we notice.</p><h2 id="reading">阅读与记录</h2><p><strong>Bold words</strong> and <em>italic words</em> belong to the same story.</p><figure><iframe title="Wide sample" width="1800" height="1012" srcdoc="Wide fixture"></iframe><iframe title="Square sample" width="720" height="720" srcdoc="Square fixture"></iframe><iframe title="Unspecified dimensions" srcdoc="Default fixture"></iframe><video controls preload="metadata" src="/themes/sapor/res/fixture.webm" width="1800" height="1012" aria-label="Wide video fixture"></video><audio controls style="width:1800px" aria-label="Wide audio fixture"></audio></figure><pre><code>' + 'reading-time-and-stories'.repeat(18) + '</code></pre>';
    for (const [i, title] of titles.entries()) {
      const day = '2024-09-' + (20 - i) + ' 10:00:00';
      insert.run(0, title, 'note-' + (i + 1), '<p>记录日常里的思考。Tom &amp; Jerry &lt;b&gt; &#x1F3F8; &amp;lt;.</p>', '', prose, day, day, '{}');
    }
    for(const i of [1,2,3,4,5]) {
      const cover = '/themes/' + slug + '/res/fixture-' + i + '.svg';
      db.prepare("UPDATE fk_post SET options = ? WHERE pathname = ?").run(JSON.stringify({featuredImage: cover}), 'note-' + i);
    }
    insert.run(0, 'Fixture protected title', 'locked', '', '', '<p>secret-story</p>', '2024-09-16 10:00:01', '2024-09-16 10:00:01', JSON.stringify({postPasswordHash: 'scrypt$' + Buffer.from('fixture-salt').toString('base64url') + '$' + crypto.scryptSync('fixturepass', 'fixture-salt', 32).toString('base64url'), featuredImage: '/should-not-load.png'}));
    const day = '2024-09-24 10:00:00';
    insert.run(1, '关于', 'about', '', '', '<p>A quiet online notebook.</p>', day, day, '{}');
    insert.run(2, '附件', 'image-file', '', '', '', day, day, JSON.stringify({
      attachment: { mime: 'image/svg+xml', url: '/themes/' + slug + '/res/preview-fixture.svg', name: 'Illustration' },
    }));
    db.exec("INSERT OR IGNORE INTO fk_cate(name,pathname) VALUES ('随笔','notes'),('远方','travel'),('阅读','books'); INSERT OR IGNORE INTO fk_tag(name,pathname) VALUES ('生活','life'); INSERT OR IGNORE INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE type=0; INSERT OR IGNORE INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE type=0;");
    db.exec("INSERT INTO fk_cate(name,pathname,pid) VALUES ('读书100%','读书100%',(SELECT id FROM fk_cate WHERE pathname='notes')); INSERT INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='读书100%') FROM fk_post WHERE pathname='note-1';");
    const schemes = [
      ['#ded2b6','#f4dfac','#b89a86','#637977','#364c4a'],
      ['#e6d6c9','#df946e','#ad827f','#81908a','#485956'],
      ['#b7d3d4','#f4e4b4','#95a999','#64897f','#4e6e66'],
      ['#ebbf9e','#ffdc9b','#bf9394','#9b8288','#644d58'],
      ['#d4d7aa','#f9e5b7','#acb598','#799d90','#446a66']
    ];
    for(const i of [1,2,3,4,5]) {
      const [sky,sun,ridge,middle,front]=schemes[i-1];
      const offset=(i*12)%48+42;
      const art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 134">'+
        '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+sun+'"/></linearGradient></defs>'+
        '<rect fill="url(#sky)" width="160" height="134"/><circle cx="'+offset+'" cy="35" r="18" fill="'+sun+'"/>'+
        '<path fill="'+ridge+'" d="M0 100 18 79 31 53 50 80 65 70 92 53 118 60 160 79v55H0Z"/>'+
        '<path fill="'+middle+'" d="M0 101 22 98 43 67 58 83 81 99 105 75 130 94 160 81v53H0Z"/>'+
        '<path fill="'+front+'" d="M0 122 29 106 68 118 112 92 136 102 160 111v23H0Z"/></svg>';
      fs.writeFileSync(path.join(site,'themes',slug,'res','fixture-'+i+'.svg'),art);
      if(i===1)fs.writeFileSync(path.join(site,'themes',slug,'res','preview-fixture.svg'),art);
    }
    server = spawn(process.execPath, [path.join(core, 'bin/firekylin.js')], { cwd: site, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    server.stderr.on('data', data => { stderr += data; });
    for (let i = 0; ; i++) {
      try { if ((await fetch(origin)).ok) break; } catch {}
      if (i === 80) throw Error('Site did not start: ' + stderr);
      await wait(200);
    }
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    const page = await context.newPage();
    const checks = [];
    const routes = ['/', '/?page=2', '/post/note-1.html', '/page/about.html', '/attachment/image-file.html', '/archives', '/categories', '/tags', '/cate/notes', '/tag/life', '/search.html?keyword=quiet'];
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 1040 : 880 });
      for (const route of routes) {
        const response = await page.goto(origin + route);
        assert.equal(response.status(), 200, route);
        assert(await page.locator('#main').isVisible(), route);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' overflows viewport');
        checks.push({ route, width, status: response.status() });
      }
      await page.goto(origin + '/categories');
      const childPath = '/cate/' + encodeURIComponent('读书100%');
      const child = page.locator('#main a[href="' + childPath + '"]');
      assert.equal(await child.count(), 1);
      const categoryResponse = page.waitForNavigation();
      await child.click();
      const childResponse = await categoryResponse;
      assert.equal(childResponse?.status(), 200);
      checks.push({route:childPath,width,status:childResponse.status()});
      assert.equal(new URL(page.url()).pathname, childPath);
      assert.match(await page.locator('#main').innerText(), /读书100%/u);
      assert.equal(await page.locator('#main .story').count(), 1);
      await page.goto(origin);
      assert.equal(await page.locator('.story').count(),4);
      assert.equal(await page.locator('.story img').count(),4);
      assert.equal(await page.locator('.date-flag').count(),4);
      assert.equal(await page.locator('[src="/should-not-load.png"]').count(),0);

      const rail = await page.locator('.featured-rail').boundingBox();
      const desk = await page.locator('#main').boundingBox();
      assert(width === 1440 ? rail.x + rail.width <= desk.x + 1 : rail.y + rail.height <= desk.y);
      assert.equal(await page.locator('.featured-rail a[href="/cate/' + encodeURIComponent('读书100%') + '"]').count(),1);
      assert.equal(await page.locator('.rail-accent a').count(),3);
      assert.equal(await page.locator('.recent-rail a[href="/post/note-1.html"]').count(),1);
      assert.equal(await page.locator('.mast-tools a[href="/rss.xml"]').count(),1);
      assert.equal(await page.locator('.date-flag').first().getAttribute('datetime'),'2024-09-20');
      assert.match(await page.locator('.story').first().innerText(),/Tom & Jerry <b> 🏸 &lt;/u);
      assert.equal(await page.locator('.story b').count(),0);
      const link=page.locator('.story h2 a').first();
      await link.focus();
      assert(await link.evaluate(el=>el===document.activeElement && getComputedStyle(el).outlineStyle==='solid'));
      await link.evaluate(el => el.blur());
      await page.evaluate(() => scrollTo(0,0));
      await page.screenshot({ path: path.join(__dirname, 'home-' + width + '.png') });
      assert(await page.locator('nav[aria-label="主导航"] a[href="/archives"]').isVisible());
      assert.equal(await page.locator('footer a[href="/rss.xml"]').count(),1);
      assert.equal(await page.locator('footer a[href="https://wordpress.org/themes/sapor/"]').count(),1);
      await page.locator('#mast-query').fill('quiet');
      await page.locator('#mast-query').press('Enter');
      await page.waitForURL('**/search.html?keyword=quiet');
      assert.match(await page.locator('.story').first().innerText(),/Tom & Jerry <b> 🏸 &lt;/u);
      await page.goto(origin);
      await page.locator('.pagination a[rel="next"]').click();
      await page.waitForURL('**/?page=2');
      assert.equal(await page.locator('[src="/should-not-load.png"]').count(),0);
      assert.doesNotMatch(await page.locator('body').innerText(),/secret-story|Fixture protected title/);
      await page.goto(origin + '/post/note-1.html');
      assert.equal(await page.locator('.prose h2').textContent(), '阅读与记录');
      const proseWidth=(await page.locator('.prose').boundingBox()).width;
      for(const element of ['iframe','video','audio']) {
        const media=await page.locator('.prose '+element).first().boundingBox();
        assert(media.width>50 && media.width<=proseWidth+1, element+' overflows real article at '+width);
      }
      for (const [title, expectedWidth, expectedHeight] of [['Wide sample', 1800, 1012], ['Square sample', 720, 720]]) {
        const frame = page.getByTitle(title);
        const sizes = await frame.evaluate(el => ({width:el.clientWidth, height:el.clientHeight, available:el.parentElement.clientWidth}));
        const expected = sizes.width * expectedHeight / expectedWidth;
        assert(sizes.width <= sizes.available && sizes.width <= expectedWidth, title + ' must fit its parent without growing');
        assert(Math.abs(sizes.height - expected) <= 2, title + ' must preserve its declared ratio at ' + width + 'px: ' + sizes.height + ' vs ' + expected);
      }
      assert.equal(await page.getByTitle('Unspecified dimensions').evaluate(el => el.clientHeight),150);
      const video = page.locator('.prose video');
      await page.waitForFunction(() => document.querySelector('.prose video')?.videoWidth > 0, null, {timeout: 5000});
      const videoBox = await video.boundingBox();
      const [intrinsicWidth, intrinsicHeight] = await video.evaluate(el => [el.videoWidth, el.videoHeight]);
      assert.deepEqual([intrinsicWidth, intrinsicHeight], [320, 180]);
      const expectedHeight = videoBox.width * intrinsicHeight / intrinsicWidth;
      console.log('sapor video', cr('./package.json').version, width, videoBox.width, videoBox.height, expectedHeight);
      assert(Math.abs(videoBox.height - expectedHeight) <= 2, 'Expected responsive video aspect ratio at ' + width + 'px');
      await page.screenshot({ path: path.join(__dirname, 'post-' + width + '.png') });
      await page.goto(origin + '/post/locked.html');
      assert.equal(await page.locator('input[name="protectPassword"]').count(), 1);
      assert.doesNotMatch(await page.locator('body').innerText(), /secret-story/);
      await page.goto(origin + '/attachment/image-file.html');
      assert.equal(await page.locator('.prose a[download]').count(), 1);
    }
    const report = { theme: pkg.title, core: cr('./package.json').version,  browser: browser.version(), checks, limits: ['Local SQLite with network requests blocked.', 'Remote comment login/submission and live upstream pixel parity not tested.'] };
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
  } finally {
    if (browser) await browser.close();
    if (server) {
      server.kill('SIGTERM');
      await Promise.race([new Promise(resolve => server.once('exit', resolve)), wait(1500)]);
    }
    if (db) db.close();
    fs.rmSync(site, { recursive: true, force: true });
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
