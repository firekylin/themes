'use strict';
(() => {
  const toc = document.querySelector('.toc-container');
  if (!toc) return;
  const list = toc.querySelector('ul');
  const headings = document.querySelectorAll('.post-content h2,.post-content h3');
  const occupied = new Set(Array.from(document.querySelectorAll('[id]'), el=>el.id));
  for (const [index, heading] of [...headings].entries()) {
    const text = heading.textContent.trim();
    if (!text) continue;
    if (!heading.id) {
      const prefix = text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'section-' + (index+1);
      let id = prefix;
      for (let n=2; occupied.has(id); n++) id = prefix + '-' + n;
      occupied.add(id);
      heading.id = id;
    }
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = '#' + encodeURIComponent(heading.id);
    anchor.textContent = text;
    item.append(anchor);
    list.append(item);
  }
  toc.hidden = !list.childElementCount;
})();
