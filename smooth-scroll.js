/* Damped page scrolling (Lenis), same feel as the earlier live site. Off when the visitor asks for reduced motion. */
(() => {
  if (!window.Lenis) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let lenis = null;
  const start = () => {
    lenis?.destroy();
    lenis = reduce.matches ? null
      : new Lenis({ autoRaf: true, lerp: 0.095, smoothWheel: true, syncTouch: false, anchors: true, overscroll: false });
    window.__lenis = lenis;
  };
  start();
  reduce.addEventListener('change', start);
  // Freeze scrolling while the WeChat QR modal or the screenshot lightbox is open (site.js locks body overflow).
  new MutationObserver(() => {
    if (!lenis) return;
    document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start();
  }).observe(document.body, { attributes: true, attributeFilter: ['style'] });
})();
