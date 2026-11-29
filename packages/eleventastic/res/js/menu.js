'use strict';
const menu = document.querySelector('.nav');
const toggle = menu?.querySelector('.nav__toggle');
if (menu && toggle) {
  menu.classList.add('has-js');
  toggle.hidden = false;
  const setOpen = open => {
    menu.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
  };
  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
}
