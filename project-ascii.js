/* Main-thread Canvas2D fallback for twinkling ASCII starfields when OffscreenCanvas/Worker is unavailable. */
(() => {
  if (window.asciiWorkers) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-project-ascii]').forEach((field, fieldIndex) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'project-ascii';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    field.prepend(canvas);
    let w = 0, h = 0, pageLeft = 0, pageTop = 0, rows = 0, cols = 0, cell = 10;
    let frame = 0, last = 0, phase = 0, visible = false;
    const pointer = { clientX: -1, clientY: -1, active: false };
    let ink = getComputedStyle(field).color;
    const seed = Math.imul(fieldIndex + 1, 1597334677);

    const draw = () => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      ctx.font = '700 10px SFMono-Regular, Consolas, monospace';
      ctx.fillStyle = ink;
      const pAct = pointer.active;
      const pxp = pAct ? pointer.clientX - pageLeft : 0;
      const pyp = pAct ? pointer.clientY - (pageTop - window.scrollY) : 0;
      for (let j = 0; j < rows; j++) {
        const py = j * 11 + 5.5;
        for (let i = 0; i < cols; i++) {
          let hsh = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + seed) | 0;
          hsh = Math.imul(hsh ^ (hsh >>> 13), 1274126177);
          hsh ^= hsh >>> 16;
          const rnd = (hsh >>> 0) / 4294967296;
          let boost = 0;
          if (pAct) {
            const pd = Math.hypot(i * cell + cell * 0.5 - pxp, py - pyp);
            if (pd < 190) boost = 1 - pd / 190;
          }
          if (rnd >= 0.072 + (boost > 0.25 ? boost * 0.03 : 0)) continue;
          const tw = 0.5 + 0.5 * Math.sin(phase * (1.35 + rnd * 36) + rnd * 300);
          if (tw <= 0.26 && boost < 0.35) continue;
          const isPlus = (tw > 0.86 && rnd < 0.024) || (boost > 0.62 && rnd < 0.04);
          const isMid = !isPlus && (rnd < 0.042 || boost > 0.42);
          ctx.globalAlpha = Math.min(1, 0.22 + tw * 0.62 + boost * 0.32);
          ctx.fillText(isPlus ? '+' : isMid ? '·' : '.', i * cell, j * 11 + 10);
        }
      }
    };

    const tick = now => {
      if (now - last >= 50) {
        phase += last ? Math.min((now - last) / 1000, 0.1) * 0.45 : 0;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const updateLoop = () => {
      cancelAnimationFrame(frame); frame = 0; last = 0;
      if (reduce.matches) { pointer.active = false; phase = 0; draw(); }
      else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const r = field.getBoundingClientRect();
      w = Math.round(r.width); h = Math.round(r.height);
      pageLeft = r.left + window.scrollX;
      pageTop = r.top + window.scrollY;
      cell = w < 500 ? 9 : 10;
      rows = Math.ceil(h / 11);
      cols = Math.ceil(w / cell);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    resize();
    addEventListener('resize', resize, { passive: true });
    addEventListener('load', resize, { passive: true });
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; updateLoop(); }).observe(field);
    const target = field.closest?.('.work,.case-hero,.closing') || field;
    target.addEventListener('pointermove', e => {
      if (reduce.matches || e.pointerType !== 'mouse') return;
      pointer.clientX = e.clientX; pointer.clientY = e.clientY;
      pointer.active = true;
    }, { passive: true });
    target.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });
    document.addEventListener('visibilitychange', updateLoop);
    reduce.addEventListener('change', updateLoop);
    addEventListener('themechange', () => { ink = getComputedStyle(field).color; draw(); });
  });
})();
