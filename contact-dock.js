// Run before site.js binds the shared clipboard and QR dialog handlers.
(() => {
  const dock = document.querySelector('.contact-dock');
  const footer = document.querySelector('#contact .contact-actions');
  if (!dock || !footer) return;
  const toggle = dock.querySelector('.contact-dock-toggle');
  const actions = dock.querySelector('.contact-dock-actions');
  for (const item of footer.children) {
    const copy = item.cloneNode(true);
    copy.removeAttribute('class');
    actions.append(copy);
  }

  let open = false;
  let timer;
  function expand(value) {
    clearTimeout(timer);
    open = value;
    dock.classList.toggle('is-open', value);
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? '收起联系方式' : '联系我');
    actions.inert = !value;
  }
  function updateVisibility() {
    const show = scrollY > 80 && footer.getBoundingClientRect().top > innerHeight - 12;
    if (!show) expand(false);
    dock.classList.toggle('is-visible', show);
    dock.inert = !show;
  }
  dock.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer);
    if (!open) timer = setTimeout(() => expand(true), 125);
  });
  dock.addEventListener('pointerleave', e => {
    clearTimeout(timer);
    if (open && e.pointerType === 'mouse' && !dock.querySelector(':focus-visible')) {
      timer = setTimeout(() => expand(false), 180);
    }
  });
  toggle.addEventListener('pointerdown', () => clearTimeout(timer));
  toggle.addEventListener('click', () => expand(!open));
  dock.addEventListener('focusout', e => {
    if (!dock.contains(e.relatedTarget)) expand(false);
  });
  document.addEventListener('keydown', e => {
    if (open && e.key === 'Escape') {
      if (dock.contains(document.activeElement)) toggle.focus({preventScroll:true});
      expand(false);
    }
  });
  document.addEventListener('pointerdown', e => {
    if (open && !dock.contains(e.target)) expand(false);
  });
  // Restore keyboard focus to a visible control after closing the QR dialog.
  const qr = document.querySelector('#wechat-modal');
  actions.querySelector('[data-open-qr]').addEventListener('click', () => {
    const observer = new MutationObserver(() => {
      if (!qr.hidden) return;
      observer.disconnect();
      if (!dock.inert) toggle.focus({preventScroll:true});
    });
    observer.observe(qr, {attributes:true, attributeFilter:['hidden']});
  });
  addEventListener('scroll', updateVisibility, {passive:true});
  addEventListener('resize', updateVisibility);
  addEventListener('pageshow', () => {expand(false); updateVisibility()});
  updateVisibility();
})();
