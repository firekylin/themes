(() => {
  const region = document.querySelector('[data-hero-slider]');
  if (!region) return;
  const slides = [...region.querySelectorAll('[data-slide]')];
  const controls = region.querySelector('[data-controls]');
  let current = 0;
  function render() {
    slides.forEach((panel, index) => { panel.hidden = index !== current; });
    controls.querySelector('[data-slide-status]').textContent = (current + 1) + ' / ' + slides.length;
  }
  region.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => {
    current = (current + Number(button.dataset.direction) + slides.length) % slides.length;
    render();
  }));
  render();
  controls.hidden = false;
})();
