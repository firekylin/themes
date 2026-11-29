(() => {
  const panel = document.querySelector('.cts-outline');
  if (!panel) return;
  const outline = panel.querySelector('ol');
  const ids = new Map();
  for (const element of document.querySelectorAll('[id]')) {
    if (!ids.has(element.id)) ids.set(element.id, element);
  }
  let count = 0;
  for (const heading of panel.parentElement.querySelectorAll('.post-body :is(h2,h3,h4)')) {
    const label = heading.textContent.trim();
    if (!label) continue;
    if (!heading.id || ids.get(heading.id) !== heading) {
      let candidate;
      do { candidate = 'cts-heading-' + ++count; } while (ids.has(candidate));
      heading.id = candidate;
      ids.set(candidate, heading);
    }
    const entry = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = label;
    link.href = '#' + encodeURIComponent(heading.id);
    entry.append(link);
    outline.append(entry);
  }
  if (outline.children.length) {
    panel.hidden = false;
    panel.parentElement.classList.add('has-outline');
  }
})();
