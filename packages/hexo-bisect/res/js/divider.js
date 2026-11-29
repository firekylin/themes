'use strict';

const surface = document.querySelector('[data-bisect]');
const slider = surface?.querySelector('input[type=range]');
const label = surface?.querySelector('label[for=fk-divider]');
if (surface && slider && label) {
  const apply = () => {
    const position = slider.valueAsNumber;
    if (Number.isFinite(position)) surface.style.setProperty('--split', position + '%');
  };
  slider.addEventListener('input', apply);
  apply();
  label.hidden = slider.hidden = false;
}
