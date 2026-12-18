/* Scroll-triggered entrance reveals for key headings and exhibition plates. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = document.querySelectorAll('.project-visual,.section-heading');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        if (!reduce.matches) e.target.animate(
          [{ transform: 'translateY(28px)', opacity: 0.55 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)' }
        );
        observer.unobserve(e.target);
      }
    }, { threshold: 0.08 });
    targets.forEach(el => observer.observe(el));
    reduce.addEventListener('change', () => {
      if (reduce.matches) document.getAnimations().forEach(a => a.cancel());
    });
  }
})();

(() => {
  const stages = [...document.querySelectorAll('.work .live-stage')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.querySelector('[data-home-bar]');
  if (!bar || !stages.length) return;
  let frame = 0;

  // A flat middle keeps the backdrop steady during small reading adjustments.
  function update() {
    frame = 0;
    const top = bar.offsetHeight;
    const height = Math.max(1, innerHeight - top);
    const values = stages.map(stage => {
      if (reduced.matches) return 1;
      const plate = stage.querySelector('.live-panel:not([hidden]) .print-mount');
      if (!plate) return 0;
      const rect = plate.getBoundingClientRect();
      const center = (rect.top + rect.height / 2 - top) / height;
      const t = Math.max(0, Math.min(1, (.49 - Math.abs(center - .5)) / .35));
      return t * t * (3 - 2 * t);
    });
    stages.forEach((stage, i) => {
      const value = values[i].toFixed(3);
      if (stage.style.getPropertyValue('--print-focus') !== value)
        stage.style.setProperty('--print-focus', value);
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const size = new ResizeObserver(schedule);
  size.observe(bar);
  size.observe(document.body);
  stages.forEach(stage => size.observe(stage));
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  reduced.addEventListener('change', schedule);
  update();
})();
