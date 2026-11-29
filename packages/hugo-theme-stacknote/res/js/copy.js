(() => {
  for (const code of document.querySelectorAll('.sn-detail .post-body pre > code')) {
    const pre = code.parentElement;
    const frame = document.createElement('div');
    frame.className = 'sn-code';
    pre.before(frame);
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '复制代码';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = getSelection();
        if (!selection) return;
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = '已选中代码';
      }
    });
    frame.append(copy, pre);
  }
})();
