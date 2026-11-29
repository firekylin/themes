(() => {
  const root = document.documentElement;
  const control = document.querySelector('[data-palette-toggle]');
  if (!control) return;
  let selected;
  try { selected = localStorage.getItem('firekylin-' + control.dataset.paletteToggle); } catch {}
  function apply() {
    const dark = selected !== 'light';
    root.dataset.theme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    control.setAttribute('aria-pressed', String(dark));
  }
  const ground = document.querySelector('[data-nun-ground]');
  let forest = false;
  try { forest = localStorage.getItem('firekylin-nuno-ground') === 'forest'; } catch {}
  function applyGround() {
    root.classList.toggle('forest', forest);
    ground?.setAttribute('aria-pressed', String(forest));
  }
  apply();
  applyGround();
  ground?.addEventListener('click', () => {
    forest = !forest;
    try { localStorage.setItem('firekylin-nuno-ground', forest ? 'forest' : 'brown'); } catch {}
    applyGround();
  });
  control.addEventListener('click', () => {
    selected = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('firekylin-' + control.dataset.paletteToggle, selected); } catch {}
    apply();
  });
})();

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.shiftKey || event.altKey ||
      !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
      (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]'))) return;
  event.preventDefault();
  window.location.assign('/search.html');
});
