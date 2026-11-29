(() => {
  const root=document.documentElement, select=document.querySelector('[data-scribe-mode]');
  if(!select) return;
  const modes=new Set(['light','sepia','dark']);
  const system=matchMedia('(prefers-color-scheme: dark)');
  let mode;
  try { mode=localStorage.getItem('firekylin-hugo-scribe'); } catch {}
  function apply(){
    const value=modes.has(mode)?mode:system.matches?'dark':'light';
    root.dataset.theme=value; root.classList.toggle('dark',value==='dark'); select.value=value;
  }
  document.querySelector('[data-scribe-label]').style.display='inline-flex';
  apply(); system.addEventListener('change',apply);
  select.addEventListener('change',()=>{ mode=select.value; try {localStorage.setItem('firekylin-hugo-scribe',mode);} catch {} apply(); });
})();
