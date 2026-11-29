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
  const grid=document.querySelector('.csg-article-grid');
  if(!grid) return;
  const nav=grid.querySelector('.csg-outline'), list=nav.querySelector('ol');
  const fragmentOwners=new Map();
  for(const element of document.querySelectorAll('[id]')){
    if(!fragmentOwners.has(element.id))fragmentOwners.set(element.id,element);
  }
  let serial=0;
  for(const heading of grid.querySelectorAll('.post-body :is(h2,h3,h4)')){
    const label=heading.textContent.trim();
    if(!label) continue;
    if(!heading.id||fragmentOwners.get(heading.id)!==heading){
      let key;
      do {key='csg-section-'+(++serial);} while(fragmentOwners.has(key));
      heading.id=key;fragmentOwners.set(key,heading);
    }
    const a=document.createElement('a');a.href='#'+encodeURIComponent(heading.id);a.textContent=label;
    const li=document.createElement('li');li.append(a);list.append(li);
  }
  if(list.childElementCount){nav.hidden=false;grid.classList.add('has-outline');}
})();
