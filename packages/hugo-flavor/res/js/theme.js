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
  const outline = document.querySelector('.fvr-outline');
  if (!outline || !outline.previousElementSibling) return;
  const list = outline.querySelector('ol');
  const fragmentOwners = new Map();
  for (const element of document.querySelectorAll('[id]')) {
    if (!fragmentOwners.has(element.id)) fragmentOwners.set(element.id, element);
  }
  const headings = outline.previousElementSibling.querySelectorAll('.post-body h2, .post-body h3, .post-body h4');
  let idCounter = 0;
  for (const heading of headings) {
    const title = heading.textContent.trim();
    if (!title) continue;
    if (heading.id === '' || fragmentOwners.get(heading.id) !== heading) {
      do {
        idCounter += 1;
        heading.id = `fvr-heading-${idCounter}`;
      } while (fragmentOwners.has(heading.id));
      fragmentOwners.set(heading.id, heading);
    }

    const entry = document.createElement('li');
    const link = document.createElement('a');
    link.setAttribute('href', `#${encodeURIComponent(heading.id)}`);
    link.textContent = title;
    entry.appendChild(link);
    list.appendChild(entry);
  }
  if (list.children.length > 0) {
    outline.hidden = false;
    outline.parentElement.classList.add('has-outline');
  }
})();
