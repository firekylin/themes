'use strict';
const html = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
const skinToggle = document.getElementById('quiet-skin');
const sheet = document.getElementById('quiet-style');
const save = (key, value) => { try { localStorage.setItem(key,value); } catch {} };
if (themeToggle) {
  themeToggle.hidden = false;
  themeToggle.addEventListener('click', () => {
    const active = html.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    html.dataset.theme = active === 'dark' ? 'light' : 'dark';
    save('quiet-theme',html.dataset.theme);
  });
}
if (skinToggle && sheet) {
  const apply = tui => {
    html.dataset.skin = tui ? 'tui' : 'standard';
    sheet.href = tui ? sheet.dataset.tui : sheet.dataset.standard;
    skinToggle.setAttribute('aria-pressed',String(tui));
  };
  skinToggle.hidden = false;
  skinToggle.setAttribute('aria-pressed',String(html.dataset.skin === 'tui'));
  skinToggle.addEventListener('click', () => {
    apply(html.dataset.skin !== 'tui');
    save('quiet-skin',html.dataset.skin);
  });
}
