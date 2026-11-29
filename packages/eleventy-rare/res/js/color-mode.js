'use strict';
(() => {
  const storageKey = document.body.classList[0] + '-color-mode';
  const toggle = document.querySelector('#color-mode');
  if (!toggle) return;
  const modes = ['auto', 'light', 'dark'];
  const names = {auto:'跟随系统', light:'浅色', dark:'深色'};
  let mode = 'auto';
  try {
    const saved = localStorage.getItem(storageKey);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  function apply() {
    document.documentElement.dataset.colorMode = mode;
    toggle.textContent = '配色：' + names[mode];
  }
  toggle.addEventListener('click', () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length];
    try { localStorage.setItem(storageKey, mode); } catch {}
    apply();
  });
  apply();
  toggle.hidden = false;
})();
