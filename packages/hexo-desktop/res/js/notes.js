'use strict';

// Move only the chosen card, within its own padded cell. Navigation remains native.
for (const handle of document.querySelectorAll('.fk-desktop-handle')) {
  const card = handle.closest('.fk-desktop-note');
  if (!card) continue;
  let x = 0;
  let y = 0;
  let active;
  const limit = n => Math.max(-8, Math.min(8, n));
  const move = (targetX, targetY) => {
    x = limit(targetX);
    y = limit(targetY);
    card.style.setProperty('--desk-x', x + 'px');
    card.style.setProperty('--desk-y', y + 'px');
  };
  handle.hidden = false;
  handle.addEventListener('keydown', event => {
    const changes = {
      ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2],
    };
    if (event.key === 'Home') {
      event.preventDefault();
      move(0, 0);
    } else if (Object.hasOwn(changes, event.key)) {
      event.preventDefault();
      const [dx, dy] = changes[event.key];
      move(x + dx, y + dy);
    }
  });
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    active = {id: event.pointerId, x: event.clientX, y: event.clientY, cardX: x, cardY: y};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', event => {
    if (active?.id !== event.pointerId) return;
    move(active.cardX + event.clientX - active.x, active.cardY + event.clientY - active.y);
  });
  const stop = (event) => {
    if (active?.id === event.pointerId) active = undefined;
  };
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    handle.addEventListener(eventName, stop);
  }
}
