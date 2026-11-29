'use strict';
const toggle = document.getElementById('theme-toggle');
if (toggle) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('excellent-theme', theme); } catch {}
  });
}
