(() => {
  const mode = document.documentElement.dataset.ending;
  if (!mode) return;
  const end = document.querySelector('#contact');
  const contact = end.querySelector('.contact');
  const footer = end.querySelector('.footer');
  const art = document.createElement('div');
  art.className = 'end-art';
  if (mode === 'f') {
    art.dataset.reveal = '';
    footer.after(art);
  } else footer.before(art);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const logo = 'assets/longzhijun-white.svg';
  function fallback() {
    const img = new Image();
    img.alt = 'LONGZHIJUN';
    img.src = logo;
    art.replaceChildren(img);
  }

  if (mode !== 'b') end.querySelector('.closing-field').remove();
  if (mode === 'a') {
    fallback();
    fetch(logo).then(r => r.text()).then(text => {
      const svg = new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
      if (svg.localName !== 'svg') return;
      svg.querySelector('title').textContent = 'LONGZHIJUN';
      const letters = [...svg.querySelectorAll('#lettering > g')];
      art.replaceChildren(svg);
      const centers = letters.map(g => {
        const box = g.getBBox();
        return (box.x + box.width / 2 - 147) / 2433;
      });
      art.addEventListener('pointermove', e => {
        if (reduce.matches) return;
        const rect = art.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        letters.forEach((g,i) => {
          const power = Math.exp(-(((centers[i]-x)*9)**2));
          g.style.strokeWidth = String(28*power);
          g.style.color = power > .62 ? '#ee4529' : '';
        });
      });
      art.addEventListener('pointerleave', () => letters.forEach(g=>g.removeAttribute('style')));
    }).catch(fallback);
  }
  if (mode === 'b') {
    // Render a still version when offscreen rendering isn't available.
    document.addEventListener('DOMContentLoaded', () => {
      if (window.asciiWorkers) return;
      const script = document.createElement('script');
      script.src = 'ascii-armillary.js?v=12';
      script.onload = () => {
        const canvas = document.createElement('canvas');
        art.append(canvas);
        const ctx = canvas.getContext('2d');
        const sphere = createArmillary();
        new ResizeObserver(() => {
          const w = canvas.width = art.clientWidth, h = canvas.height = art.clientHeight;
          ctx.fillStyle = 'white';
          ctx.font = 'bold 10px monospace';
          sphere.draw({ w,h,fit:true,phase:0,reducedFrame:true,cell:8,
            cols:Math.ceil(w/8),rows:Math.ceil(h/11),clip:{left:0,top:0,right:w,bottom:h} },
            (i,j,ch,alpha) => {ctx.globalAlpha=alpha;ctx.fillText(ch,i*8,j*11+10)});
        }).observe(art);
      };
      document.head.append(script);
    });
    art.dataset.fitSphere = '';
    art.classList.add('textmode-field');
    art.dataset.asciiMode = 'armillary';
    art.setAttribute('aria-hidden','true');
  }
  if (mode === 'c') {
    art.lang = 'en';
    art.innerHTML = '<span>we</span><span>make</span><span>magic<a aria-label="发邮件给龙致君" href="'+contact.querySelector('a').getAttribute('href')+'"><span>↗</span></a></span>';
  }
  if (mode === 'd') {
    fallback();
    const img = art.firstChild;
    img.decode().then(()=>particles(img)).catch(fallback);
  }

  const single = mode === 'f';
  const magic = mode === 'e' || single;
  const phrase = single ? 'WE MAKE MAGIC' : 'We make magic.';
  const displayFont = single ? '500 200px Helvetica, "Helvetica Neue", Arial, sans-serif' : '400 200px "Rhymes Display", serif';
  if (magic) {
    art.lang = 'en';
    art.textContent = phrase;
    document.fonts.load(displayFont, art.textContent)
      .then(() => particles()).catch(() => { art.textContent = phrase; });
  }

  function paintSpread(ctx, w, h, step) {
    const letters = [...phrase.replaceAll(' ', '')];
    const gap = Math.max(step * 1.7, w * .008);
    const space = w * .037;
    const startWidth = w < 650 ? .58 : .43;
    const glyphs = letters.map((char, i) => {
      const m = ctx.measureText(char);
      const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const t = i / (letters.length - 1);
      // A single vertical stem carries more ink than the curved sides of G and C.
      const optical = char === 'I' ? .80 : 1;
      const weight = (startWidth + 1.95 * t ** 1.65) * (ink / 100) ** .85 * optical;
      // Give the two facing verticals in GI a little more room than IC.
      const extra = char === 'I' ? gap * .6 : char === 'C' ? gap * .2 : 0;
      const before = (i ? gap : 0) + (i === 2 || i === 6 ? space : 0) + extra;
      return { char,m,ink,weight,before };
    });
    const unit = (w - glyphs.reduce((sum, g) => sum + g.before, 0)) /
      glyphs.reduce((sum, g) => sum + g.weight, 0);
    let x = 0;
    glyphs.forEach(({char,m,ink,weight,before}) => {
      x += before;
      ctx.save();
      ctx.translate(x,0);
      ctx.scale(weight * unit / ink,h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
      ctx.fillText(char,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
      ctx.restore();
      x += weight * unit;
    });
  }

  function paintMagic(ctx, width, height, step) {
    ctx.save();
    ctx.font = displayFont;
    ctx.fillStyle = ctx.strokeStyle = 'white';
    ctx.lineJoin = 'round';
    const pad = step * 1.6;
    const w = width - pad * 2, h = height - pad * 2;
    if (single) {
      const top = height * .03;
      ctx.translate(0,top);
      paintSpread(ctx,width,height - top,step);
      ctx.restore();
      return;
    }
    const narrow = width / height < 1.42;
    const rows = narrow
      ? [['We',0,0,.62,.30],['make',.07,.32,.93,.30],['magic',0,.65,.88,.35]]
      : [['We make',0,0,.78,.48],['magic',.27,.50,.64,.50]];
    ctx.letterSpacing = '-6px';
    for (const [text,x,y,wide,tall] of rows) {
      const m = ctx.measureText(text);
      const sx = w*wide/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft);
      const sy = h*tall/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
      ctx.save();
      ctx.translate(pad+w*x,pad+h*y);
      ctx.scale(sx,sy);
      ctx.lineWidth = step * .65 / Math.min(sx,sy);
      ctx.strokeText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
      ctx.fillText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
      ctx.restore();
    }
    const radius = w * (narrow ? .047 : .032);
    ctx.beginPath();
    ctx.arc(width-pad-radius, height-pad-h*(narrow ? .085 : .116)-radius, radius, 0, Math.PI*2);
    ctx.fillStyle = 'red';
    ctx.fill();
    ctx.restore();
  }

  function particles(img) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',magic ? phrase : '由字符组成的 LONGZHIJUN');
    art.replaceChildren(canvas);
    let width, height, step, points, frame, start, visible = false;
    let mouse = null;
    // Keep the solid lettering on small screens and touch-only devices.
    const solid = single ? matchMedia('(max-width: 800px), (hover: none) and (pointer: coarse)') : null;
    const glyphs = magic ? phrase.replace(/[ .]/g, '') + '01+@#%' : 'LONGZHIJUN01+/=@#%';
    function layout() {
      width = art.clientWidth;
      height = art.clientHeight;
      if (!width || !height) return;
      step = magic ? Math.max(2.55, width / 245, height / 136) : Math.max(2.1, width / 210);
      if (single) step = Math.max(1.45, width / 320, height / 206);
      const ratio = magic ? Math.min(2, 3200 / width) : 2;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      if (single) canvas.style.height = height + "px";
      ctx.scale(ratio,ratio);
      if (magic) paintMagic(ctx,width,height,step);
      else ctx.drawImage(img,0,0,width,height);
      if (solid?.matches) {
        points = mouse = null;
        canvas.dataset.phase = 'solid';
        return;
      }
      const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
      ctx.font = 'bold '+step*1.4+'px monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      points = [];
      // Use whole cells so the outer particles stay inside the canvas on resize.
      const dx = single ? width / Math.ceil(width / (step * .8)) : step * .8;
      const dy = single ? height / Math.ceil(height / step) : step;
      for(let y=dy/2;y<height;y+=dy) {
        for(let x=single ? dx/2 : step/2;x<width;x+=dx) {
          const offset = (Math.floor(y*ratio)*canvas.width+Math.floor(x*ratio))*4;
          const alpha = pixels[offset+3];
          if (alpha<40) continue;
          const r=Math.random();
          points.push({x,y,red:magic && pixels[offset+1]<128,
            dx:single ? 0 : (Math.random()-.5)*width,dy:single ? 0 : (Math.random()-.5)*height*2,
            vx:0,vy:0,r,char:glyphs[Math.floor(Math.random()*glyphs.length)]});
        }
      }
      syncVisibility();
      draw(performance.now());
    }
    function wake() {
      if (points && !frame && visible && !document.hidden) frame=requestAnimationFrame(t=>{frame=0;draw(t)});
    }
    function draw(now) {
      if (!points) return;
      if (visible) start ??= now;
      const elapsed=single || reduce.matches ? 2500 : now - (start ?? now);
      const radius=Math.min(110,width*.13);
      let moving = elapsed<1800;
      ctx.clearRect(0,0,width,height);
      for(const p of points) {
        const drift = elapsed >= 1800 ? 0 : Math.max(0,1-Math.max(0,elapsed-440*p.r-250*p.x/width)/1040)**3;
        const dx=mouse?p.x-mouse.x:0,dy=mouse?p.y-mouse.y:0;
        const dist=Math.hypot(dx,dy);
        const force=mouse && !reduce.matches ? Math.max(0,1-dist/radius)**2 : 0;
        const push=radius*force*(.4+p.r)/(dist+1);
        p.vx+=(dx*push-p.vx)*.16;
        p.vy+=(dy*push-p.vy)*.16;
        if(Math.abs(dx*push-p.vx)+Math.abs(dy*push-p.vy)>.1) moving=true;
        ctx.fillStyle=p.red || force>.04 || (drift>.02 && p.r>.6) ? '#ff5436' : '#faf9f6';
        ctx.globalAlpha=(.86+.14*p.r)*(1-.75*drift);
        ctx.fillText(p.char,p.x+p.dx*drift+p.vx,p.y+p.dy*drift+p.vy);
      }
      canvas.dataset.phase = elapsed < 1800 ? 'assembling' : 'ready';
      if (moving) wake();
    }
    if (solid) solid.addEventListener('change',layout);
    new ResizeObserver(layout).observe(art);
    // Deep links can cross several thresholds while the page and fonts settle.
    const lead = single ? 320 : 0;
    function syncVisibility() {
      const rect = art.getBoundingClientRect();
      visible = rect.bottom > 0 && rect.top < innerHeight + lead;
      if (visible) wake();
    }
    new IntersectionObserver(syncVisibility,{rootMargin:`0px 0px ${lead}px 0px`,threshold:[0,.15]}).observe(art);
    art.addEventListener('pointermove',e=>{
      if(!points || reduce.matches) return;
      const r=canvas.getBoundingClientRect();
      mouse={x:e.clientX-r.left,y:e.clientY-r.top};wake();
    });
    for (const type of ['pointerleave','pointercancel']) art.addEventListener(type,()=>{mouse=null;wake()});
    document.addEventListener('visibilitychange',wake);
    reduce.addEventListener('change',wake);
  }
})();
