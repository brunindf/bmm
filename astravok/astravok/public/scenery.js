/* Cenários animados da batalha, um por planeta. Tudo é desenhado na hora, sem imagens. */
const Scenery = (() => {
  const TAU = Math.PI * 2, W = 1280, H = 960;
  const mix = (a, b, k) => a + (b - a) * k, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const rand = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
  function noise(x, y, z, s) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z);
    const e = k => mix(mix(hash(X, Y, Z + k, s), hash(X + 1, Y, Z + k, s), u), mix(hash(X, Y + 1, Z + k, s), hash(X + 1, Y + 1, Z + k, s), u), v);
    return mix(e(0), e(1), w);
  }
  const fbm = (x, y, z, s, o = 5) => { let a = .5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * noise(x, y, z, s + i); n += a; a *= .5; x *= 2.03; y *= 2.03; z *= 2.03; } return r / n; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- planeta: textura enrolada em uma esfera, girando de verdade ---------- */
  const TW = 512, TH = 256;
  function globe({ D = 230, seed, paint, clouds, tilt = .3, light = [-.62, -.5, .6], air }) {
    const tex = new Float32Array(TW * TH * 4), cl = clouds && new Float32Array(TW * TH);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const la = (y / TH - .5) * Math.PI, lo = x / TW * TAU, p = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], q = paint(p, seed), i = (y * TW + x) * 4;
      tex[i] = q[0]; tex[i + 1] = q[1]; tex[i + 2] = q[2]; tex[i + 3] = q[3] || 0;
      if (cl) cl[y * TW + x] = clouds(p, seed + 50);
    }
    const cv = canvas(D, D), g = cv.getContext('2d'), im = g.createImageData(D, D), out = im.data, px = [], R = D / 2;
    const c = Math.cos(-tilt), n = Math.sin(-tilt), L = [light[0] * c - light[1] * n, light[0] * n + light[1] * c, light[2]];
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const X = (x + .5 - R) / R, Y = (y + .5 - R) / R, r = X * X + Y * Y; if (r >= 1) continue;
      const Z = Math.sqrt(1 - r), lit = X * L[0] + Y * L[1] + Z * L[2];
      px.push([(y * D + x) * 4, Math.floor((Math.atan2(X, Z) / TAU + .5) * TW), Math.min(TH - 1, Math.floor((Math.asin(Y) / Math.PI + .5) * TH)) * TW, .05 + .98 * step(-.12, .85, lit), Math.min(1, (1 - Math.sqrt(r)) * R / 1.4) * 255, Math.pow(1 - Z, 2.6) * step(-.25, .6, lit)]);
    }
    const idx = new Int32Array(px.length * 3), val = new Float32Array(px.length * 3); px.forEach((p, i) => { idx.set(p.slice(0, 3), i * 3); val.set(p.slice(3), i * 3); });
    let last = -1;
    return (ctx, x, y, r, turn, glow = 1) => {
      const key = Math.floor(turn * TW * 2);
      if (key !== last) {
        last = key; const a = Math.floor(turn * TW), b = Math.floor(turn * 1.45 * TW);
        for (let i = 0, m = idx.length; i < m; i += 3) {
          const o = idx[i], t = (idx[i + 2] + (idx[i + 1] + a & TW - 1)) * 4, s = val[i], e = tex[t + 3] * glow, k = cl ? cl[idx[i + 2] + (idx[i + 1] + b & TW - 1)] : 0, rim = val[i + 2];
          for (let j = 0; j < 3; j++) out[o + j] = (tex[t + j] * (1 - k) + 238 * k) * (s + e) + air[j] * rim;
          out[o + 3] = val[i + 1];
        }
        g.putImageData(im, 0, 0);
      }
      const h = ctx.createRadialGradient(x, y, r * .95, x, y, r * 1.28); h.addColorStop(0, `rgba(${air},.34)`); h.addColorStop(1, `rgba(${air},0)`);
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, r * 1.28, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.drawImage(cv, -r, -r, r * 2, r * 2); ctx.restore();
    };
  }
  const crater = (p, s, n = 26) => { let v = 0; for (let i = 0; i < n; i++) { const a = hash(i, 1, 0, s) * TAU, y = hash(i, 2, 0, s) * 2 - 1, q = Math.sqrt(1 - y * y), d = Math.hypot(p[0] - q * Math.cos(a), p[1] - y, p[2] - q * Math.sin(a)) / (.08 + hash(i, 3, 0, s) * .2); if (d < 1) v = Math.min(v, d < .8 ? -.34 : -.34 + (d - .8) * 3); else if (d < 1.25) v = Math.max(v, (1.25 - d) * .9); } return v; };

  const SURFACE = {
    thalur: ([x, y, z], s) => { const h = fbm(x * 2.1, y * 2.1, z * 2.1, s), ice = step(.78, .92, Math.abs(y) + h * .12); let c = lerp3([4, 26, 96], [22, 104, 190], step(.34, .6, h)); if (h > .635) c = lerp3([70, 190, 190], [196, 188, 130], step(.635, .67, h)); return lerp3(c, [228, 242, 255], ice); },
    sylvar: ([x, y, z], s) => { const h = fbm(x * 2, y * 2, z * 2, s), w = Math.abs(fbm(x * 3.2, y * 3.2, z * 3.2, s + 9) - .5); let c = lerp3([20, 74, 26], [112, 160, 54], fbm(x * 5, y * 5, z * 5, s + 3)); if (h < .42) c = lerp3([10, 58, 84], [24, 110, 110], h / .42); else if (w < .02) c = [40, 130, 130]; return lerp3(c, [214, 226, 190], step(.86, .98, Math.abs(y))); },
    kharg: (p, s) => { const [x, y, z] = p, h = fbm(x * 2.6, y * 2.6, z * 2.6, s), k = crater(p, s), c = lerp3([84, 30, 24], [196, 104, 66], step(.3, .7, h)), b = 1 + k; return [c[0] * b, c[1] * b, c[2] * b]; },
    ignath: ([x, y, z], s) => { const h = fbm(x * 2.4, y * 2.4, z * 2.4, s), w = Math.abs(fbm(x * 2.9 + h, y * 2.9, z * 2.9, s + 7) - .5), f = 1 - step(0, .045, w), l = step(.6, .72, h); const e = Math.max(f, l); const c = lerp3([44, 24, 22], [92, 46, 30], h); return [...lerp3(c, [255, mix(110, 214, e * h), 34], e), e * .85]; },
    moon: (p, s) => { const h = fbm(p[0] * 3, p[1] * 3, p[2] * 3, s), k = 1 + crater(p, s, 18), v = mix(96, 176, h) * k; return [v, v * .99, v * .96]; }
  };
  const wisps = ([x, y, z], s) => step(.53, .72, fbm(x * 2.4, y * 4.2, z * 2.4, s)) * .85;

  /* ---------- fundo, estrelas, cometas ---------- */
  function nebula(seed, A, B, power) {
    const w = 240, h = 150, c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / 52, v = y / 52, q = fbm(u, v, 0, seed, 4), n = step(.42, .86, fbm(u + q * 1.8, v + q * 1.4, 2, seed + 4, 5)), k = step(.3, .7, fbm(u * .8, v * .8, 5, seed + 8, 3)), t = lerp3(A, B, k), i = (y * w + x) * 4;
      for (let j = 0; j < 3; j++) im.data[i + j] = t[j] * n * power; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  // Trajetórias: a mesma conta serve para o desenho e para o som.
  function comets(t, seed, { every, life }, view) {
    const out = [];
    for (let n = Math.floor(t / every) - 1, m = 0; m < 2; m++, n++) {
      const r = rand(seed * 991 + n * 7717 + 5); r(); r(); const at = n * every + r() * (every * .45), u = (t - at) / life; if (u < 0 || u > 1) continue;
      const dir = r() < .5 ? 1 : -1, a = .22 + r() * .5, far = view.w * .62 + 300, y0 = (r() - .75) * view.h * .8;
      out.push({ n, u, dir, a, pos: k => [W / 2 + dir * mix(-far, far, k), H / 2 + y0 + Math.tan(a) * mix(-far, far, k) * .55 + 90] });
    }
    return out;
  }
  function meteor(t, seed, every, view) {
    const n = Math.floor(t / every), r = rand(seed * 313 + n * 5003 + 3); r(); r(); const u = (t - n * every - r() * every * .5) / .75; if (u < 0 || u > 1) return null;
    return { n, u, x0: W / 2 + (r() - .5) * view.w * .9, y0: H / 2 + (r() - .6) * view.h * .8, a: .5 + r() * .5, d: r() < .5 ? 1 : -1 };
  }
  function comet(ctx, t, seed, spec, view) {
    const { color, size = 1, tail = 260 } = spec;
    for (const { n, u, dir, a, pos } of comets(t, seed, spec, view)) {
      const [x, y] = pos(u), vx = dir * 1, vy = Math.tan(a) * .55, q = Math.hypot(vx, vy), ux = -vx / q, uy = -vy / q, L = tail * size;
      const fade = Math.min(1, u * 8, (1 - u) * 8);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade;
      for (const [off, len, wd, al] of [[0, 1, 7, .5], [.1, .72, 13, .2], [-.07, .85, 10, .16]]) {
        const ex = x + (ux - uy * off) * L * len, ey = y + (uy + ux * off) * L * len, g = ctx.createLinearGradient(x, y, ex, ey); g.addColorStop(0, `rgba(${color},${al})`); g.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - uy * wd * size, y + ux * wd * size); ctx.lineTo(ex, ey); ctx.lineTo(x + uy * wd * size, y - ux * wd * size); ctx.fill();
      }
      for (let i = 0; i < 16; i++) { const k = (i / 16 + t * .5 + i * .37) % 1, w = (hash(i, n, 0, 3) - .5) * 34 * k * size; ctx.fillStyle = `rgba(${color},${.6 * (1 - k)})`; ctx.fillRect(x + ux * L * k - uy * w, y + uy * L * k + ux * w, 2, 2); }
      const g = ctx.createRadialGradient(x, y, 0, x, y, 15 * size); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.25, `rgba(${color},.75)`); g.addColorStop(1, `rgba(${color},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 15 * size, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  function streak(ctx, t, seed, every, color, view) { // estrela cadente rápida
    const m = meteor(t, seed, every, view); if (!m) return;
    const { u, x0, y0, a, d } = m, l = 360 * u, x = x0 + d * Math.cos(a) * l, y = y0 + Math.sin(a) * l, T = 120 * Math.sin(u * Math.PI);
    const g = ctx.createLinearGradient(x, y, x - d * Math.cos(a) * T, y - Math.sin(a) * T); g.addColorStop(0, `rgba(${color},.95)`); g.addColorStop(1, `rgba(${color},0)`); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d * Math.cos(a) * T, y - Math.sin(a) * T); ctx.stroke();
  }
  function rocks(seed) { // sprites de asteroides, escuros para não confundir com as naves
    return [0, 1, 2, 3].map(k => { const c = canvas(64, 64), g = c.getContext('2d'), r = rand(seed + k * 77); r(); g.translate(32, 32); g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = 17 + r() * 12; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); const l = g.createLinearGradient(-20, -20, 22, 22); l.addColorStop(0, '#7a584a'); l.addColorStop(.6, '#38251f'); l.addColorStop(1, '#170f0d'); g.fillStyle = l; g.fill(); g.clip(); g.fillStyle = '#0000004d'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((r() - .5) * 34, (r() - .5) * 34, 2 + r() * 5, 0, TAU); g.fill(); } return c; });
  }
  function arcRing(ctx, x, y, r, k, tilt, from, to, list) { ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); for (const [q, w, col] of list) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 0, r * q, r * q * k, 0, from, to); ctx.stroke(); } ctx.restore(); }

  const BITS = [...Array(90)].map((_, i) => [hash(i, 0, 0, 2) * TAU, 1.42 + hash(i, 1, 0, 2) * .62, .5 + hash(i, 2, 0, 2)]);
  function halo(c, X, Y, R, t, front) { // anel de brasas de Ignath: metade atrás, metade na frente
    arcRing(c, X, Y, R, .26, -.35, front ? 0 : Math.PI, front ? Math.PI : TAU, [[1.52, 9, 'rgba(255,120,20,.28)'], [1.7, 5, 'rgba(255,190,80,.3)'], [1.9, 7, 'rgba(200,60,10,.25)']]);
    c.save(); c.translate(X, Y); c.rotate(-.35); for (const [a0, q, s] of BITS) { const a = a0 + t * .34 / q; if ((Math.sin(a) > 0) !== front) continue; c.fillStyle = `rgba(255,${150 + s * 60},70,${.55 + .4 * Math.sin(t * 3 + a0 * 9)})`; c.fillRect(Math.cos(a) * R * q, Math.sin(a) * R * q * .26, 2.4 * s, 2.4 * s); } c.restore();
  }
  const PASS = { // cometas e meteoros de cada cenário
    thalur: { comet: [3, { every: 11, life: 9, color: '130,205,255', size: 1.15 }], streak: [8, 4.3, '200,230,255'], hot: false },
    sylvar: { comet: [9, { every: 16, life: 10, color: '170,255,150', size: .9 }], streak: [4, 3.6, '215,255,190'], hot: false },
    kharg: { comet: [5, { every: 6.5, life: 3.2, color: '255,150,90', size: .8, tail: 200 }], streak: [2, 3.1, '255,205,170'], hot: true },
    ignath: { comet: [7, { every: 8, life: 4.5, color: '255,170,60', size: 1.1, tail: 230 }], streak: [6, 4, '255,225,160'], hot: true }
  };
  const PLANET = {
    thalur: { seed: 5, paint: SURFACE.thalur, clouds: wisps, tilt: .35, air: [90, 170, 255] },
    sylvar: { seed: 21, paint: SURFACE.sylvar, clouds: p => wisps(p, 90) * .6, tilt: -.3, air: [130, 230, 120] },
    kharg: { seed: 14, paint: SURFACE.kharg, tilt: .2, air: [255, 120, 80] },
    ignath: { seed: 40, paint: SURFACE.ignath, tilt: -.25, air: [255, 140, 40] }
  };
  const SCENES = {
    thalur() {
      const planet = globe(PLANET.thalur), moon = globe({ D: 90, seed: 31, paint: SURFACE.moon, tilt: .1, air: [150, 170, 200] });
      const X = 960, Y = 262, R = 112;
      return { sky: [[30, 90, 200], [40, 170, 190], .3, 12], stars: '200,225,255', draw(c, t, v) {
        const a = t * .16, mx = X + Math.cos(a) * 214, my = Y + Math.sin(a) * 52, back = Math.sin(a) < 0, m = () => moon(c, mx, my, 21, t * .03);
        if (back) m(); planet(c, X, Y, R, t * .016); if (!back) m();
        const b = -t * .1 + 2; moon(c, 236 + Math.cos(b) * 26, 690 + Math.sin(b) * 12, 38, t * .02);
        comet(c, t, ...PASS.thalur.comet, v); streak(c, t, ...PASS.thalur.streak, v);
      } };
    },
    sylvar() {
      const planet = globe(PLANET.sylvar), moon = globe({ D: 90, seed: 44, paint: SURFACE.moon, tilt: .4, air: [170, 210, 150] });
      const sky = canvas(8, 72), sg = sky.getContext('2d');
      const curtain = ['60,240,150', '150,255,90'].map(col => { const k = canvas(4, 128), g = k.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, `rgba(${col},0)`); l.addColorStop(.72, `rgba(${col},.75)`); l.addColorStop(1, `rgba(${col},0)`); g.fillStyle = l; g.fillRect(0, 0, 4, 128); return k; });
      return { sky: [[30, 130, 60], [120, 150, 30], .24, 33], stars: '225,245,215', draw(c, t, v) {
        c.save(); c.globalCompositeOperation = 'lighter'; // aurora: cortinas finas que ondulam
        const L = W / 2 - v.w / 2, Z = 8, w = Math.ceil(v.w / Z); if (sky.width !== w) sky.width = w; else sg.clearRect(0, 0, w, sky.height);
        sg.globalCompositeOperation = 'lighter'; // desenha pequeno e amplia: leve e sem emendas
        for (let k = 0; k < 3; k++) for (let x = 0; x < w; x += 2) {
          const q = L + x * Z, y = 300 + k * 44 + Math.sin(q * .0042 + t * .22 + k) * 62 + Math.sin(q * .011 - t * .3 + k * 2) * 20, h = 210 + 70 * Math.sin(q * .006 + k * 2 + t * .17);
          sg.globalAlpha = Math.max(0, .1 + .13 * Math.sin(q * .008 - t * .25 + k * 1.9) + .05 * Math.sin(q * .03 + t * .9 + k)); sg.drawImage(curtain[k % 2], x, (y - h) / Z, 2, h * 1.25 / Z);
        }
        c.drawImage(sky, L, 0, w * Z, sky.height * Z);
        c.restore();
        planet(c, 312, 668, 118, t * .014); const a = t * .13 + 1; moon(c, 1010 + Math.cos(a) * 30, 236 + Math.sin(a) * 12, 34, t * .02);
        for (let i = 0; i < 46; i++) { // esporos luminosos à deriva
          const s = .3 + hash(i, 0, 0, 5) * .7, x = W / 2 - v.w / 2 + ((hash(i, 1, 0, 5) * v.w + t * 11 * s) % v.w), y = H / 2 - v.h / 2 + (((hash(i, 2, 0, 5) * v.h - t * 7 * s) % v.h) + v.h) % v.h + Math.sin(t * .7 + i) * 12, al = (.25 + .3 * Math.sin(t * 1.3 + i * 2)) * s; if (al <= 0) continue;
          const g = c.createRadialGradient(x, y, 0, x, y, 7 * s + 2); g.addColorStop(0, `rgba(220,255,150,${al})`); g.addColorStop(1, 'rgba(150,255,90,0)'); c.fillStyle = g; c.fillRect(x - 9, y - 9, 18, 18); }
        streak(c, t, ...PASS.sylvar.streak, v); comet(c, t, ...PASS.sylvar.comet, v);
      } };
    },
    kharg() {
      const planet = globe(PLANET.kharg), rk = rocks(6), belt = [...Array(34)].map((_, i) => ({ u: hash(i, 0, 0, 8), v: (hash(i, 1, 0, 8) + hash(i, 2, 0, 8) - 1) * 100, s: .16 + Math.pow(hash(i, 3, 0, 8), 2) * .62, w: (hash(i, 4, 0, 8) - .5) * .8, k: i % 4 }));
      return { sky: [[150, 32, 26], [120, 70, 30], .24, 57], stars: '255,226,212', draw(c, t, v) {
        planet(c, 948, 270, 116, t * .013);
        const n = Math.floor(t / 2.9), q = t - n * 2.9 - hash(n, 0, 0, 4) * 1.6; // relâmpago na sombra do planeta
        if (q > 0 && q < .42) { const al = Math.abs(Math.sin(q * 30)) * (1 - q / .42), x = 948 + 34 + hash(n, 1, 0, 4) * 44, y = 270 + 10 + hash(n, 2, 0, 4) * 50, g = c.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, `rgba(255,225,240,${al * .8})`); g.addColorStop(1, 'rgba(255,120,120,0)'); c.save(); c.beginPath(); c.arc(948, 270, 115, 0, TAU); c.clip(); c.fillStyle = g; c.fillRect(x - 40, y - 40, 80, 80); c.restore(); }
        for (const b of belt) { const u = (b.u + t * (.004 + b.s * .006)) % 1, L = v.w + 160, x = W / 2 - L / 2 + u * L, y = 742 - (x - W / 2) * .2 + b.v; c.save(); c.translate(x, y); c.rotate(t * b.w + b.k); c.globalAlpha = .9; const z = 64 * b.s; c.drawImage(rk[b.k], -z / 2, -z / 2, z, z); c.restore(); }
        comet(c, t, ...PASS.kharg.comet, v); streak(c, t, ...PASS.kharg.streak, v);
      } };
    },
    ignath() {
      const planet = globe(PLANET.ignath), sun = globe({ D: 130, seed: 66, tilt: .2, air: [255, 200, 90], light: [0, 0, 1], paint: ([x, y, z], q) => { const h = fbm(x * 4, y * 4, z * 4, q); return [...lerp3([214, 92, 14], [255, 226, 130], step(.32, .62, h)), .75]; } }), X = 330, Y = 664, R = 104;
      return { sky: [[190, 70, 10], [140, 20, 40], .25, 71], stars: '255,236,205', draw(c, t, v) {
        const S = [1010, 230], pul = 1 + Math.sin(t * .9) * .06, g = c.createRadialGradient(S[0], S[1], 30, S[0], S[1], 175 * pul); g.addColorStop(0, 'rgba(255,190,80,.75)'); g.addColorStop(.18, 'rgba(255,140,40,.36)'); g.addColorStop(1, 'rgba(255,90,0,0)'); c.fillStyle = g; c.fillRect(S[0] - 190, S[1] - 190, 380, 380);
        sun(c, S[0], S[1], 44, t * .02, .9 + .1 * Math.sin(t * 1.1));
        halo(c, X, Y, R, t, false); planet(c, X, Y, R, t * .015, .82 + .18 * Math.sin(t * 1.4)); halo(c, X, Y, R, t, true);
        for (let i = 0; i < 44; i++) { const s = .4 + hash(i, 0, 0, 9), y = H / 2 - v.h / 2 + (((hash(i, 1, 0, 9) * v.h - t * 24 * s) % v.h) + v.h) % v.h, x = W / 2 - v.w / 2 + hash(i, 2, 0, 9) * v.w + Math.sin(t * .8 + i) * 18; c.fillStyle = `rgba(255,${120 + s * 60},40,${.22 + .25 * Math.sin(t * 2.2 + i * 3)})`; c.beginPath(); c.arc(x, y, 1.6 * s, 0, TAU); c.fill(); }
        comet(c, t, ...PASS.ignath.comet, v); streak(c, t, ...PASS.ignath.streak, v);
      } };
    }
  };
  function create(kind) {
    const s = SCENES[kind](), neb = nebula(s.sky[3], s.sky[0], s.sky[1], s.sky[2]), r = rand(s.sky[3] * 31), stars = [...Array(300)].map(() => ({ x: r(), y: r(), z: .5 + r() * 1.2, p: r() * TAU, f: .5 + r() * 1.8, big: r() < .07 }));
    // o contexto chega em coordenadas do mapa (1280x960); view é a área visível, que pode ser mais larga
    const back = (c, t, v) => {
      const L = W / 2 - v.w / 2, T = H / 2 - v.h / 2, dx = Math.sin(t * .02) * 26, dy = Math.cos(t * .016) * 18;
      c.fillStyle = '#000'; c.fillRect(L, T, v.w, v.h); c.imageSmoothingEnabled = true; c.drawImage(neb, L - 40 + dx, T - 40 + dy, v.w + 80, v.h + 80);
      for (const q of stars) { const x = L + ((q.x * v.w + t * q.z * .9) % v.w), y = T + q.y * v.h, a = .3 + .5 * (.5 + .5 * Math.sin(t * q.f + q.p)); c.fillStyle = `rgba(${s.stars},${a})`; const z = q.z * 1.25; c.fillRect(x - z / 2, y - z / 2, z, z);
        if (q.big) { const l = 9 * Math.pow(.5 + .5 * Math.sin(t * q.f * 1.3 + q.p), 3); c.fillRect(x - l, y - .5, l * 2, 1); c.fillRect(x - .5, y - l, 1, l * 2); } }
    };
    return Object.assign((c, t, v) => { back(c, t, v); s.draw(c, t, v); }, { back });
  }
  const made = {}, get = k => made[k] || (made[k] = create(k)); // cada cenário é montado uma vez só
  // Cometas e meteoros no ar agora, para o som. path() dá, do instante atual até o fim, a posição na tela (-1 a 1).
  function passing(kind, t, v) {
    const p = PASS[kind], out = [], N = 24, rel = (x, y) => [(x - W / 2) / (v.w / 2), (y - H / 2) / (v.h / 2)];
    for (const q of comets(t, ...p.comet, v)) out.push({ id: kind + 'c' + q.n, hot: p.hot, left: (1 - q.u) * p.comet[1].life, path: () => [...Array(N)].map((_, i) => rel(...q.pos(mix(q.u, 1, i / (N - 1))))) });
    const m = meteor(t, p.streak[0], p.streak[1], v); if (m) out.push({ id: kind + 'm' + m.n, meteor: true, left: (1 - m.u) * .75, path: () => [...Array(N)].map((_, i) => { const l = 360 * mix(m.u, 1, i / (N - 1)); return rel(m.x0 + m.d * Math.cos(m.a) * l, m.y0 + Math.sin(m.a) * l); }) });
    return out;
  }
  return { create, get, passing, globe: (kind, D) => globe({ ...PLANET[kind], D }), ring(kind, c, x, y, r, t, front) { if (kind === 'ignath') halo(c, x, y, r, t, front); }, KINDS: Object.keys(SCENES) };
})();
