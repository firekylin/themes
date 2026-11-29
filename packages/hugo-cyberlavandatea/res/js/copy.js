(() => {
  if (!navigator.clipboard?.writeText) return;
  for (const code of document.querySelectorAll('.clt-detail .post-body pre > code')) {
    const block = code.parentElement;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'clt-copy';
    button.textContent = '复制代码';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = '已复制';
      } catch {
        button.textContent = '复制失败';
      }
    });
    block.before(button);
  }
})();
