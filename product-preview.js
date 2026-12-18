const covers = document.querySelectorAll('.product-preview');
const study = document.documentElement.dataset.workStudy;
if (study) {
  for (const cover of covers) {
    const title = cover.closest('.proj').querySelector('h3').textContent.trim();
    cover.setAttribute('aria-label', '查看项目：' + title);
    cover.querySelector('.touch-hint').textContent = '查看项目 ↗';
  }
  if (study === 'c') installCursor();
} else {
  covers.forEach(enablePreview);
}

function installCursor() {
  const pointer = document.createElement('div');
  pointer.className = 'project-cursor';
  pointer.setAttribute('aria-hidden', 'true');
  pointer.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20 20 4M5 4h15v15"/></svg><span>查看项目</span>';
  document.body.append(pointer);
  const fine = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  let active;
  function hide() {
    active?.classList.remove('has-cursor');
    active = null;
    pointer.classList.remove('is-visible');
  }
  function follow(event) {
    if (!fine.matches || event.pointerType !== 'mouse') return hide();
    pointer.style.translate = event.clientX + 'px ' + event.clientY + 'px';
    if (active === event.currentTarget) return;
    hide();
    // Commit the entry point before enabling the follow transition.
    pointer.getBoundingClientRect();
    active = event.currentTarget;
    active.classList.add('has-cursor');
    pointer.classList.add('is-visible');
  }
  for (const link of document.querySelectorAll('.proj h3 a, .product-preview')) {
    link.addEventListener('pointerenter', follow);
    link.addEventListener('pointermove', follow);
    link.addEventListener('pointerleave', hide);
    link.addEventListener('pointercancel', hide);
    link.addEventListener('click', hide);
  }
  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
  document.addEventListener('keydown', hide);
  fine.addEventListener('change', hide);
}

function enablePreview(cover) {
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
