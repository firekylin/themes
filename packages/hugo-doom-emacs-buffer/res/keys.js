'use strict';
// Keyboard shortcuts are opt-in and scoped to the focusable reading pane (WCAG 2.1.4).
const pane = document.getElementById('main');
const help = document.querySelector('.buffer-help');
pane.addEventListener('keydown', event => {
  if (event.target !== pane || event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing) return;
  const buffer = pane.querySelector('.entry-title');
  switch (event.key) {
    case '?': help.open = true; help.querySelector('summary').focus(); break;
    case 'b': if (!buffer) return; buffer.focus(); break;
    case 'm': location.assign('/'); break;
    case 't': location.assign('/tags'); break;
    case 'j': window.scrollBy(0, 90); break;
    case 'k': window.scrollBy(0, -90); break;
    case 'g': window.scrollTo(0, 0); break;
    case 'G': window.scrollTo(0, document.documentElement.scrollHeight); break;
    default: return;
  }
  event.preventDefault();
});
