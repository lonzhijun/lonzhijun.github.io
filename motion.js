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
