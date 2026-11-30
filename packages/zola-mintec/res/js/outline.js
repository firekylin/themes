(() => {
  const article = document.querySelector('.detail');
  const body = article?.querySelector('.post-body');
  const outline = article?.querySelector('.outline');
  if (!body || !outline) return;
  const headings = [...body.querySelectorAll('h2,h3')];
  if (!headings.length) return;

  const owners = new Map();
  for (const element of document.querySelectorAll('[id]')) {
    if (element.id && !owners.has(element.id)) owners.set(element.id, element);
  }

  const list = outline.querySelector('ol');
  for (const [index, heading] of headings.entries()) {
    const text = heading.textContent.trim();
    if (!text) continue;
    let id = heading.id;
    if (!id || owners.get(id) !== heading) {
      const base = 'mintec-section-' + (index + 1);
      id = base;
      let suffix = 2;
      while (owners.has(id)) id = base + '-' + suffix++;
      heading.id = id;
      owners.set(id, heading);
    }
    const row = document.createElement('li');
    row.className = 'depth-' + heading.tagName.substring(1);
    const anchor = document.createElement('a');
    anchor.href = '#' + encodeURIComponent(id);
    anchor.textContent = text;
    row.append(anchor);
    list.append(row);
  }
  if (!list.children.length) return;
  outline.hidden = false;
  let target = '';
  try { target = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if (target && owners.get(target) && headings.includes(owners.get(target))) {
    owners.get(target).scrollIntoView();
  }
})();
