(() => {
  const button = document.getElementById('fk-heibai-toggle');
  if (!button) return;
  const html = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try {
    choice = localStorage.getItem('firekylin:hexo-heibai:appearance');
  } catch {}
  const refresh = () => {
    if (choice === 'dark' || choice === 'light') html.dataset.heibai = choice;
    const dark = choice === 'dark' || (choice !== 'light' && system.matches);
    button.setAttribute('aria-pressed', String(dark));
  };
  button.addEventListener('click', () => {
    choice = button.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
    try {
      localStorage.setItem('firekylin:hexo-heibai:appearance', choice);
    } catch {}
    refresh();
  });
  system.addEventListener?.('change', refresh);
  refresh();
  button.hidden = false;
})();
