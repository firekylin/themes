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
  const content = document.querySelector('.snb-detail .post-body');
  const bar = document.querySelector('.snb-progress');
  if (!bar || !content) return;
  let queued = false;
  function update() {
    queued = false;
    const rect = content.getBoundingClientRect();
    const range = rect.height - innerHeight * 0.55;
    bar.hidden = range < 160;
    if (bar.hidden) return;
    const read = 100 * (innerHeight * 0.35 - rect.top) / range;
    bar.value = Math.min(100, Math.max(0, read));
  }
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  if (typeof ResizeObserver === 'function') new ResizeObserver(schedule).observe(content);
  schedule();
})();
