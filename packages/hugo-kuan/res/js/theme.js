(() => {
  const root = document.documentElement;
  const control = document.querySelector('[data-palette-toggle]');
  if (!control) return;
  const preference = matchMedia('(prefers-color-scheme: dark)');
  let selected;
  try { selected = localStorage.getItem('firekylin-' + control.dataset.paletteToggle); } catch {}
  function apply() {
    const dark = selected === 'dark' || (selected !== 'light' && preference.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    control.setAttribute('aria-pressed', String(dark));
  }
  apply();
  preference.addEventListener('change', apply);
  control.addEventListener('click', () => {
    selected = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('firekylin-' + control.dataset.paletteToggle, selected); } catch {}
    apply();
  });
})();

(() => {
  const controls = document.querySelector('.kan-controls');
  if (!controls) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'kan-focus-button';
  const root = document.documentElement;
  function setFocus(active) {
    root.classList.toggle('kan-reading-focus', active);
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? '退出专注阅读' : '专注阅读';
  }
  button.addEventListener('click', () => setFocus(!root.classList.contains('kan-reading-focus')));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.classList.contains('kan-reading-focus')) {
      setFocus(false);
      button.focus();
    }
  });
  setFocus(false);
  controls.append(button);
})();
