(() => {
  const toc = document.querySelector('[data-techlog-toc]');
  if (!toc) return;
  const headings = [...document.querySelectorAll('.tl-detail .post-body :is(h2,h3)[id]')];
  if (headings.length < 2) return;
  const list = toc.querySelector('ul');
  for (const heading of headings) {
    const item = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + encodeURIComponent(heading.id);
    a.textContent = heading.textContent.trim();
    item.append(a);
    list.append(item);
  }
  toc.hidden = false;
})();
