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
  const button=document.querySelector('[data-voice-switch]');
  if(!button) return;
  let voice;
  try {voice=localStorage.getItem('firekylin-duality-voice');} catch {}
  function apply(){
    const lab=voice==='lab';document.documentElement.dataset.voice=lab?'lab':'work';
    button.setAttribute('aria-pressed',String(lab));
  }
  button.hidden=false;apply();
  button.addEventListener('click',()=>{voice=voice==='lab'?'work':'lab';try{localStorage.setItem('firekylin-duality-voice',voice);}catch{}apply();});
})();
