'use strict';
(() => {
  const dialog = document.getElementById('quick-search');
  const button = document.getElementById('quick-search-open');
  if (!dialog?.showModal || !button) return;
  function open() {
    if (dialog.open) return;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  button.hidden = false;
  button.addEventListener('click',open);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  dialog.addEventListener('close', () => button.focus());
})();
