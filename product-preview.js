for (const cover of document.querySelectorAll('.product-preview')) {
  const frame = cover.querySelector('.product-frame');
  const image = frame.querySelector('img');
  let touchInput = false;
  let generation = 0;

  async function show(view) {
    if (view === cover.dataset.view) return;
    const token = ++generation;
    cover.dataset.view = view;
    delete cover.dataset.ready;
    if (view !== 'full') return;
    // Flush the new style before waiting, including on a mid-slide reversal.
    frame.getBoundingClientRect();
    await Promise.allSettled([image.decode(), ...frame.getAnimations().map(a => a.finished)]);
    if (token === generation) cover.dataset.ready = '';
  }

  cover.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') show('full');
  });
  cover.addEventListener('pointerdown', e => {
    touchInput = e.pointerType === 'touch' || e.pointerType === 'pen';
  });
  cover.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !cover.matches(':focus-visible')) show('rest');
  });
  cover.addEventListener('click', e => {
    if (!e.detail || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (touchInput && cover.dataset.view !== 'full') {
      e.preventDefault();
      show('full');
    }
  });
  cover.addEventListener('focus', () => { if (cover.matches(':focus-visible')) show('full'); });
  cover.addEventListener('blur', () => show('rest'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') show('rest'); });
  document.addEventListener('pointerdown', e => { if (!cover.contains(e.target)) show('rest'); });
}
