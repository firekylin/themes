(() => {
  const enhanced = new Set();
  for (const link of document.querySelectorAll('.tufte-detail .post-body .footnote-ref a[href^="#"]')) {
    const id = link.hash.slice(1);
    const note = document.getElementById(id);
    if (!note || !note.closest('.footnotes') || enhanced.has(id)) continue;
    const clone = note.cloneNode(true);
    clone.querySelectorAll('.footnote-backref').forEach(el => el.remove());
    const text = clone.textContent.trim();
    if (!text) continue;
    enhanced.add(id);
    const beside = document.createElement('span');
    beside.className = 'tufte-live-note';
    beside.setAttribute('aria-hidden', 'true');
    beside.textContent = link.textContent.trim() + ' ' + text;
    link.closest('.footnote-ref').after(beside);
  }
})();
