/* 浑天 · Armillary — the hero sculpture.
   A ray-marched armillary sphere (浑天仪, an instrument both Renaissance Europe and ancient China built)
   shaded like carved stone. A 太极 is inlaid on the core sphere, the horizon ring carries the eight
   trigrams (先天八卦). It is drawn larger than the cover and cropped by its edges.
   The viewer's cursor is the light source. Runs inside ascii-worker.js. */

const ARM_RAMP = ' .,:;=+*#%@';
const ARM_TRIGRAMS = '☰☴☵☶☷☳☲☱'; // Fu Xi order, walking round the horizon
const ARM_BG = ' .·:-=+'; // lighter, smaller-looking glyphs for the layer underneath
const ARM_CHARS = ARM_RAMP + ARM_TRIGRAMS + ARM_BG;

/* ---- small vector helpers (plain numbers, no allocation in the hot loop) ---- */
function armRot(ax, ay, az) { // returns 3x3 row-major matrix for Rz*Ry*Rx
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx
  ];
}
function armMul(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
}

// Flat band ring lying in the local xz-plane (normal = local y). w = radial half-width, t = half-thickness.
function armRing(px, py, pz, R, w, t) {
  const qx = Math.abs(Math.hypot(px, pz) - R) - w, qy = Math.abs(py) - t;
  const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0;
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0);
}

function createArmillary() {
  const scratch = { n: 0, c: null, inv: null, ad: null };
  // Interlaced march: each frame ray-marches every other row and reuses the rest from the previous frame.
  // code: 0 = empty, 1..n = index+1 into ARM_SOLID; alpha alongside.
  const ARM_SOLID = ARM_RAMP + ARM_TRIGRAMS;
  const cache = { cols: 0, rows: 0, code: null, alpha: null, parity: 0, fresh: false };
  function colScratch(n) {
    if (scratch.n < n) { scratch.n = n; scratch.c = new Float32Array(n * 5); scratch.inv = new Float32Array(n); scratch.ad = new Float32Array(n); }
    return scratch;
  }
  const INTRO_DUR = 1.9;
  const S = { hit: 0, lx: -0.55, ly: 0.62, lz: 0.56, px: 0, py: 0, t: 0, introElapsed: 0 };
  let G, A, Ein, Ecl, Col; // frames, rebuilt each frame
  let gx, gy, gz; // scratch for transformed point

  // Scene SDF in model space. Sets S.hit to the id of the nearest part.
  function map(x, y, z) {
    // world -> model (global view tilt)
    const mx = G[0] * x + G[1] * y + G[2] * z, my = G[3] * x + G[4] * y + G[5] * z, mz = G[6] * x + G[7] * y + G[8] * z;
    let d = armRing(mx, my, mz, 1.0, 0.11, 0.035), id = 1; // horizon ring, fixed and horizontal
    let e = armRing(mx, mz, my, 0.88, 0.07, 0.035); // meridian ring, fixed and vertical (plane xy)
    if (e < d) { d = e; id = 2; }
    // model -> rotating inner assembly (polar axis = local y)
    const ax = A[0] * mx + A[1] * my + A[2] * mz, ay = A[3] * mx + A[4] * my + A[5] * mz, az = A[6] * mx + A[7] * my + A[8] * mz;
    e = armRing(ax, ay, az, 0.76, 0.065, 0.03); // equator
    if (e < d) { d = e; id = 3; }
    const ex = Ecl[0] * ax + Ecl[1] * ay + Ecl[2] * az, ey = Ecl[3] * ax + Ecl[4] * ay + Ecl[5] * az, ez = Ecl[6] * ax + Ecl[7] * ay + Ecl[8] * az;
    e = armRing(ex, ey, ez, 0.76, 0.085, 0.028); // ecliptic, 23.4° to the equator
    if (e < d) { d = e; id = 4; }
    e = armRing(ax, az, ay, 0.7, 0.05, 0.03); // colure, through the poles
    if (e < d) { d = e; id = 5; }
    const r = Math.hypot(ax, az); // polar axis rod
    e = Math.max(r - 0.028, Math.abs(ay) - 1.04);
    if (e < d) { d = e; id = 6; }
    e = Math.hypot(ax, ay, az) - 0.4; // core sphere
    if (e < d) { d = e; id = 7; gx = ax; gy = ay; gz = az; }
    S.hit = id;
    return d;
  }

  function build(phase, pointer, introRem) {
    const par = pointer ? pointer : { x: 0, y: 0 };
    const introPitch = 0.3 * introRem;
    const introYaw = -1.35 * introRem;
    const introRoll = -0.2 * introRem;
    G = armRot(-0.42 + introPitch + par.y * 0.12, introYaw + par.x * 0.22, introRoll); // look slightly down onto the instrument
    const lat = 0.62; // polar axis tilt
    const introSpin = -2.6 * introRem; // brisk spin during zoom-out, decelerating smoothly into steady orbit
    A = armMul(armRot(0, phase * 0.9 + introSpin, 0), armRot(0, 0, -lat)); // undo the axis tilt, then spin about it
    Ecl = armRot(0.409, 0, 0);
  }

  // taiji test on the unit disc; true = dark (yin)
  function yin(a, b) {
    const up = Math.hypot(a, b - 0.5), dn = Math.hypot(a, b + 0.5);
    if (up < 0.16) return true;
    if (dn < 0.16) return false;
    if (up < 0.5) return false;
    if (dn < 0.5) return true;
    return a < 0;
  }

  /* Draw one frame. emit(col,row,char,alpha). Returns cells visited. */
  function draw(f, emit) {
    const { w, h, cols, rows, cell, clip, phase } = f;
    const narrow = w < 700;
    const now = performance.now();
    const firstFrame = S.t === 0;
    const dtIntro = firstFrame ? 0 : Math.min((now - S.t) / 1000, 0.08);
    const dt = firstFrame ? 1 : Math.min((now - S.t) / 1000, 0.25);
    S.t = now;
    if (f.reducedFrame) S.introElapsed = INTRO_DUR;
    else if (!firstFrame) S.introElapsed = Math.min(INTRO_DUR, S.introElapsed + dtIntro);
    const introT = Math.min(1, S.introElapsed / INTRO_DUR);
    const introRem = f.reducedFrame ? 0 : Math.pow(1 - introT, 3.5);
    const introActive = introRem > 0.002;
    const introAlpha = f.reducedFrame ? 1 : Math.min(1, 0.22 + introT * 2.4);
    f.introActive = introActive;

    // fill the cover: starts oversized and sweeps/shrinks smoothly into its signature right-shifted crop
    const baseR = f.fit ? Math.min(w,h) * .38 : (narrow ? h * 0.4 : Math.max(w * 0.4, h * 0.62));
    const R = baseR * (1 + 1.4 * introRem);
    const cx = w * (f.fit ? .52 : (narrow ? .55 : .6) - .08 * introRem);
    const cy = h * (f.fit ? .51 : (narrow ? .52 : .5));
    const P = f.pointer && f.pointer.active ? { x: (f.pointer.x - cx) / (R * 2.2), y: (f.pointer.y - cy) / (R * 2.2) } : null;
    // Ease the tilt and the light toward their targets (time-based, so entering or leaving the cover
    // glides instead of snapping). Leaving eases back to rest more slowly than following the cursor.
    const ease = tau => f.reducedFrame ? 1 : 1 - Math.exp(-dt / tau);
    const ptx = P ? Math.max(-1, Math.min(1, P.x)) : 0, pty = P ? Math.max(-1, Math.min(1, P.y)) : 0;
    const kt = ease(P ? 0.35 : 0.9);
    S.px += (ptx - S.px) * kt; S.py += (pty - S.py) * kt;
    build(phase, { x: S.px, y: S.py }, introRem);

    // light: cursor when present, otherwise a slow orbit from the upper left (Renaissance convention)
    let tx, ty, tz;
    if (P) { tx = P.x * 2.2; ty = -P.y * 2.2; tz = 0.9; }
    else { tx = -0.75 + 0.35 * Math.sin(phase * 0.5); ty = 0.7 + 0.15 * Math.cos(phase * 0.4); tz = 0.65; }
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const k = ease(P ? 0.25 : 0.9);
    S.lx += (tx - S.lx) * k; S.ly += (ty - S.ly) * k; S.lz += (tz - S.lz) * k;
    const ll = Math.hypot(S.lx, S.ly, S.lz), Lx = S.lx / ll, Ly = S.ly / ll, Lz = S.lz / ll;

    const rampN = ARM_RAMP.length - 1;
    let visited = 0;
    const i0 = Math.max(0, Math.floor(clip.left / cell)), i1 = Math.min(cols, Math.ceil(clip.right / cell));

    /* Underlayer — 万象归一: five dim streams of dust that start wide at the screen edges and gather into
       the instrument, with soft pulses travelling inward. Per-column values computed once per frame. */
    const bgN = ARM_BG.length - 1, ny = 1 / h;
    const half = Math.max(cx, w - cx) || 1;
    const sc = colScratch(i1);
    for (let i = i0; i < i1; i++) {
      const px = i * cell + cell * 0.5;
      const ad = Math.min(1, Math.abs(px - cx) / half);
      const spread = 0.12 + 0.88 * ad, sig = 0.03 + 0.022 * ad;
      sc.inv[i] = 1 / (sig * sig);
      sc.ad[i] = ad;
      for (let k = 0; k < 5; k++) {
        sc.c[i * 5 + k] = cy * ny + (k - 2) * 0.2 * spread * 0.95 + 0.07 * spread * Math.sin(ad * 6.5 + k * 1.3 + phase * 1.2);
      }
    }
    const pAct = f.pointer && f.pointer.active, pxp = pAct ? f.pointer.x : 0, pyp = pAct ? f.pointer.y : 0;
    if (cache.cols !== cols || cache.rows !== rows || f.reducedFrame) {
      cache.cols = cols; cache.rows = rows; cache.code = new Uint8Array(cols * rows); cache.alpha = new Float32Array(cols * rows); cache.fresh = false;
    }
    const fullPass = !cache.fresh || introActive; // march every row during entrance shrink/spin to avoid interlacing artifacts
    cache.parity ^= 1;
    const j0 = Math.max(0, Math.floor(clip.top / 11) - 1), j1 = Math.min(rows, Math.ceil(clip.bottom / 11) + 1);
    for (let j = j0; j < j1; j++) {
      const py = j * 11 + 5.5;
      for (let i = i0; i < i1; i++) {
        visited++;
        const px = i * cell + cell * 0.5;
        const u = (px - cx) / R, v = -(py - cy) / R;
        const rr = u * u + v * v;

        /* ---- the sculpture ---- */
        const ck = j * cols + i;
        if (!fullPass && (j & 1) !== cache.parity) { // reuse last frame's result for this row
          const code = cache.code[ck];
          if (code) { emit(i, j, ARM_SOLID[code - 1], cache.alpha[ck]); continue; }
          if (code === 0 && rr < 1.32 && cache.alpha[ck] < 0) continue; // a hit cell that rendered blank
        } else if (rr < 1.32) {
          cache.code[ck] = 0; cache.alpha[ck] = 0;
          let z = Math.sqrt(1.32 - rr), zEnd = -z, steps = 0, hit = false;
          while (z > zEnd && steps < 36) {
            const d = map(u, v, z);
            if (d < 0.005) { hit = true; break; }
            z -= Math.max(d * 0.95, 0.008);
            steps++;
          }
          if (hit) {
            const id = S.hit, hx = gx, hy = gy, hz = gz;
            const e = 0.004;
            const d1 = map(u + e, v - e, z - e), d2 = map(u - e, v - e, z + e), d3 = map(u - e, v + e, z - e), d4 = map(u + e, v + e, z + e);
            const nx = d1 - d2 - d3 + d4, ny = -d1 - d2 + d3 + d4, nz = -d1 + d2 - d3 + d4;
            const nl = Math.hypot(nx, ny, nz) || 1;
            const Nx = nx / nl, Ny = ny / nl, Nz = nz / nl;
            const nd = Nx * Lx + Ny * Ly + Nz * Lz;
            const wrap = Math.max(0, (nd + 0.25) / 1.25);
            const rz = 2 * nd * Nz - Lz; // reflected light toward the viewer (0,0,1)
            const spec = rz > 0 ? Math.pow(rz, 22) : 0;
            const ao = 1 - (steps / 36) * 0.45;
            let lum = (0.07 + 0.8 * wrap * wrap + 0.4 * spec) * ao;

            if (id === 7) { // 太极 inlay on the core
              const r = Math.hypot(hx, hy, hz) || 1;
              const a = (hz < 0 ? -hx : hx) / r, b = hy / r;
              if (yin(a, b)) lum *= 0.1;
            }
            if (id === 1) { // trigrams engraved on the horizon ring
              const mx = G[0] * u + G[1] * v + G[2] * z, mz = G[6] * u + G[7] * v + G[8] * z;
              let th = Math.atan2(mz, mx) / (Math.PI / 4); // 8 sectors
              const s = Math.round(th), off = Math.abs(th - s);
              if (off < 0.07 && Ny > 0.2) {
                const ti = (s + 8) % 8, ta = Math.min(1, 0.55 + lum) * introAlpha;
                cache.code[ck] = ARM_RAMP.length + ti + 1; cache.alpha[ck] = ta;
                emit(i, j, ARM_TRIGRAMS[ti], ta); continue;
              }
              const tick = Math.abs(th * 6 - Math.round(th * 6));
              if (tick < 0.08 && Ny > 0.2) lum *= 0.45; // fine degree graduations
            }
            lum = Math.min(1, lum);
            const ci = Math.round(lum * rampN);
            if (ci > 0) { const a = (0.3 + lum * 0.7) * introAlpha; cache.code[ck] = ci + 1; cache.alpha[ck] = a; emit(i, j, ARM_RAMP[ci], a); }
            else cache.alpha[ck] = -1; // solid but unlit: keep the underlayer from showing through
            continue;
          }
        } else {
          cache.code[ck] = 0; cache.alpha[ck] = 0;
        }

        /* ---- underlayer, only where the sculpture is absent ---- */
        const yn = py * ny, ad = sc.ad[i], inv = sc.inv[i], base = i * 5;
        let best = 9;
        for (let k = 0; k < 5; k++) { const d = yn - sc.c[base + k]; const dd = d * d; if (dd < best) best = dd; }
        let dens = best * inv < 4 ? Math.exp(-best * inv) : 0;
        let glow = 0;
        if (pAct) { // the cursor's light also catches the dust
          const pd = Math.hypot(px - pxp, py - pyp);
          if (pd < 240) glow = 1 - pd / 240;
        }
        if (dens < 0.12 && glow < 0.35) {
          // a sparse sky of twinkling stars fills the quiet corners
          let hsh = (i * 374761393 + j * 668265263) | 0; hsh = Math.imul(hsh ^ (hsh >>> 13), 1274126177); hsh ^= hsh >>> 16;
          const rnd = (hsh >>> 0) / 4294967296;
          if (rnd < 0.045) {
            const tw = 0.5 + 0.5 * Math.sin(phase * (1.2 + rnd * 40) + rnd * 300);
            if (tw > 0.35) emit(i, j, tw > 0.9 && rnd < 0.012 ? '+' : rnd < 0.02 ? '·' : '.', (0.12 + tw * 0.32) * introAlpha);
          }
          continue;
        }
        const pulse = 0.7 + 0.3 * Math.sin(ad * 16 + phase * 2.4 + yn * 4);
        const val = Math.min(1, dens * pulse + glow * 0.25);
        const bi = Math.min(bgN, Math.round(val * bgN) + (glow > 0.5 ? 1 : 0));
        if (bi > 0) emit(i, j, ARM_BG[bi], (0.14 + 0.36 * val + glow * 0.2) * introAlpha);
      }
    }
    cache.fresh = !introActive;
    return visited;
  }
  return { draw };
}
