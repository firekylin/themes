'use strict';
if (navigator.clipboard?.writeText) {
  for (const code of document.querySelectorAll('.post-content pre > code')) {
    const button = document.createElement('button');
    button.className = 'copy-code';
    button.type = 'button';
    button.textContent = '复制代码';
    button.setAttribute('aria-live','polite');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = '已复制';
      } catch {
        button.textContent = '复制失败，请手动复制';
      }
    });
    code.parentElement.before(button);
  }
}
