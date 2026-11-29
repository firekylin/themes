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
  const input=document.querySelector('[data-dooz-font]');
  if(!input) return;
  let current;
  try {current=localStorage.getItem('firekylin-dooz-font');} catch {}
  function apply(){const mode=current==='sans'?'sans':'serif';document.documentElement.dataset.doozProse=mode;input.value=mode;}
  apply();input.closest('.doz2-font').hidden=false;
  input.addEventListener('change',()=>{current=input.value;try{localStorage.setItem('firekylin-dooz-font',current);}catch{}apply();});
})();
