(() => {
  const select = document.querySelector('[data-train-palette]');
  if (!select) return;
  const values = new Set(['retro', 'light', 'dark']);
  let stored;
  try { stored = localStorage.getItem('firekylin-trainsh-palette'); } catch {}
  select.value = values.has(stored) ? stored : 'retro';
  function apply() { document.documentElement.dataset.theme = select.value; }
  apply();
  select.addEventListener('change', () => {
    apply();
    try { localStorage.setItem('firekylin-trainsh-palette', select.value); } catch {}
  });
})();
