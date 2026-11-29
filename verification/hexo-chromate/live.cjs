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

async function contrastAt(locator, expectedInk, expectedSurface) {
  const { ink, surface } = await locator.evaluate(node => {
    const ink = getComputedStyle(node).color;
    for (let parent = node; parent; parent = parent.parentElement) {
      const surface = getComputedStyle(parent).backgroundColor;
      if (surface !== 'rgba(0, 0, 0, 0)' && surface !== 'transparent') return { ink, surface };
    }
    throw Error('Theme has no opaque reading surface');
  });
  assert.equal(ink, expectedInk);
  assert.equal(surface, expectedSurface);
  function luminance(rgb) {
    const [r,g,b] = rgb.match(/\d+/g).map(value => {
      const v = Number(value) / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  }
  const pair = [luminance(ink), luminance(surface)].sort((a,b) => b-a);
  const contrast = (pair[0]+.05) / (pair[1]+.05);
  assert(contrast >= 4.5, 'Insufficient reading contrast: ' + contrast);
  return contrast;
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

    db = new Database(path.join(site, 'data/firekylin.sqlite'));
    const option = db.prepare('INSERT INTO fk_options (key,value) VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value = excluded.value');
    option.run('theme', slug);
    option.run('themeConfig', JSON.stringify({ announcement: '周末公告 <春天>' }));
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
    const prose = '<p>Here are a few notes about places, seasons and the things we notice.</p><h2 id="reading">阅读与记录</h2><p><strong>Bold words</strong> and <em>italic words</em> belong to the same story.</p><pre><code>' + 'reading-time-and-stories'.repeat(18) + '</code></pre>';
    for (const [i, title] of titles.entries()) {
      const day = '2026-11-' + (20 - i) + ' 10:00:00';
      insert.run(0, title, 'note-' + (i + 1), '<p>记录日常里的思考。Writing down the things worth noticing.</p>', '', prose, day, day, i === 0 ? JSON.stringify({ featuredImage: '/themes/' + slug + '/res/preview-fixture.svg' }) : '{}');
    }
    const day = '2026-11-24 10:00:00';
    insert.run(1, '关于', 'about', '', '', '<p>A quiet online notebook.</p>', day, day, '{}');
    insert.run(2, '附件', 'image-file', '', '', '', day, day, JSON.stringify({
      attachment: { mime: 'image/svg+xml', url: '/themes/' + slug + '/res/preview-fixture.svg', name: 'Illustration' },
    }));
    db.exec("INSERT OR IGNORE INTO fk_cate(name,pathname) VALUES ('随笔','notes'); INSERT OR IGNORE INTO fk_tag(name,pathname) VALUES ('生活','life'); INSERT OR IGNORE INTO fk_post_cate(post_id,cate_id) SELECT id,(SELECT id FROM fk_cate WHERE pathname='notes') FROM fk_post WHERE type=0; INSERT OR IGNORE INTO fk_post_tag(post_id,tag_id) SELECT id,(SELECT id FROM fk_tag WHERE pathname='life') FROM fk_post WHERE type=0;");
    fs.writeFileSync(path.join(site, 'themes', slug, 'res/preview-fixture.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect fill="#b9d9d9" width="120" height="80"/><circle cx="91" cy="25" r="12" fill="#ebc0a0"/><path d="M0 72 43 25 90 72 111 44 120 59V80H0Z" fill="#46657c"/></svg>');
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
    const darkReading = [];
    const routes = ['/', '/?page=2', '/post/note-1.html', '/page/about.html', '/attachment/image-file.html', '/archives', '/categories', '/tags', '/cate/notes', '/tag/life', '/search.html?keyword=quiet'];
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 880 });
      for (const route of routes) {
        const response = await page.goto(origin + route);
        assert.equal(response.status(), 200, route);
        assert(await page.locator('#main').isVisible(), route);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' overflows viewport');
        checks.push({ route, width, status: response.status() });
      }
      await page.goto(origin);
      assert.equal(await page.locator('.fk-post-list > li').count(), 4);
      assert.equal(await page.locator('.pagination a[rel="next"]').count(), 1);
      assert(await page.locator('.fk-chromate-entry .fk-cover').first().evaluate(image => image.decode().then(() => image.naturalWidth > 0)));
      assert.equal(await page.locator('.fk-chromate-note').textContent(), '周末公告 <春天>');
      assert.equal(await page.locator('.fk-chromate-note *').count(), 0);
      const normal = await page.locator('.fk-chromate-entry article').first().evaluate(el => getComputedStyle(el).backgroundColor);
      await page.emulateMedia({ colorScheme: 'dark' });
      const dark = await page.locator('.fk-chromate-entry article').first().evaluate(el => getComputedStyle(el).backgroundColor);
      assert.equal(normal, 'rgb(255, 255, 255)');
      assert.equal(dark, 'rgb(34, 37, 45)');
      darkReading.push({ width, listingContrast: await contrastAt(page.locator('.fk-chromate-copy > p').first(), 'rgb(228, 230, 237)', 'rgb(34, 37, 45)') });
      await page.emulateMedia({ colorScheme: 'light' });
      await page.screenshot({ path: path.join(__dirname, 'home-' + width + '.png') });
      await page.locator('.pagination a[rel="next"]').click();
      await page.waitForURL('**/?page=2');
      await page.goto(origin + '/post/note-1.html');
      assert.equal(await page.locator('.fk-chromate-note').count(), 0);
      assert.equal(await page.locator('.fk-prose h2').textContent(), '阅读与记录');
      await page.emulateMedia({ colorScheme: 'dark' });
      const check = darkReading.at(-1);
      check.articleContrast = await contrastAt(page.locator('.fk-prose > p').first(), 'rgb(228, 230, 237)', 'rgb(24, 26, 31)');
      check.headingContrast = await contrastAt(page.locator('.fk-prose > h2').first(), 'rgb(228, 230, 237)', 'rgb(24, 26, 31)');
      await page.emulateMedia({ colorScheme: 'light' });
      await page.screenshot({ path: path.join(__dirname, 'post-' + width + '.png') });
      await page.goto(origin + '/attachment/image-file.html');
      assert.equal(await page.locator('.fk-media a[download]').count(), 1);
    }
    const report = { theme: pkg.title, core: cr('./package.json').version, coreRevision: execFileSync('git', ['-C', core, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), browser: browser.version(), checks, darkReading, limits: ['Local SQLite with network requests blocked.', 'Remote comment login/submission and live upstream pixel parity not tested.'] };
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
