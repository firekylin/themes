(() => {
  const toc = document.querySelector('[data-techlog-toc]');
  if (!toc) return;
  const headings = [...document.querySelectorAll('.tl-detail .post-body :is(h2,h3)')];
  if (headings.length < 2) return;
  const used = new Set([...document.querySelectorAll('[id]')].map(el => el.id));
  let incomingHash;
  try { incomingHash = decodeURIComponent(location.hash.slice(1)); } catch {}
  let generatedTarget;
  const list = toc.querySelector('ul');
  for (const heading of headings) {
    const title = heading.textContent.trim();
    if (!heading.id) {
      const slug = title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'section';
      let id = slug;
      let suffix = 2;
      while (used.has(id)) id = slug + '-' + suffix++;
      used.add(id);
      heading.id = id;
      if (id === incomingHash) generatedTarget = heading;
    }
    const item = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + encodeURIComponent(heading.id);
    a.textContent = title || '章节';
    item.append(a);
    list.append(item);
  }
  toc.hidden = false;
  if (generatedTarget) requestAnimationFrame(() => generatedTarget.scrollIntoView());
})();
