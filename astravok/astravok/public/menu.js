/* Fundo animado do menu: o planeta sorteado, a esquadra dele em cruzeiro e rivais que cruzam ao longe. */
const MenuSky = (() => {
  const SHIFT = { thalur: [225, 330], kharg: [232, 322], sylvar: [-222, -70], ignath: [-245, -64] }, RIVAL = { thalur: 'kharg', kharg: 'thalur', sylvar: 'ignath', ignath: 'sylvar' }, TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  function ship(c, cls, race, x, y, a, z, t, seed, alpha = 1) {
    const im = Art.shipImage(cls, race); if (!im.complete) return; const p = Art.PAL[race];
    c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(a);
    const g0 = c.createRadialGradient(0, 0, z * .2, 0, 0, z * .85); g0.addColorStop(0, p.acc + '66'); g0.addColorStop(1, p.acc + '00'); c.fillStyle = g0; c.beginPath(); c.arc(0, 0, z * .85, 0, TAU); c.fill();
    const l = z * (1.15 + .22 * Math.sin(t * 17 + seed) + .1 * Math.sin(t * 41 + seed)), g = c.createLinearGradient(-z * .36, 0, -z * .36 - l, 0); g.addColorStop(0, p.lite); g.addColorStop(1, p.lite + '00');
    c.fillStyle = g; c.beginPath(); c.moveTo(-z * .36, -z * .11); c.lineTo(-z * .36 - l, 0); c.lineTo(-z * .36, z * .11); c.fill();
    c.rotate(Math.PI / 2); c.drawImage(im, -z / 2, -z / 2, z, z); c.restore();
  }
  // v: área visível em coordenadas do mapa, com o centro em 640,480
  return Object.assign((c, kind, t, v) => {
    const [dx, dy] = SHIFT[kind], tall = v.h > v.w, right = dx > 0;
    c.save(); c.translate(dx, dy); Scenery.get(kind)(c, t, { w: v.w + Math.abs(dx) * 2, h: v.h + Math.abs(dy) * 2 }); c.restore();
    // rivais ao longe, a cada 15 segundos
    const n = Math.floor(t / 15), u = (t - n * 15) / 8; if (u < 1) { const d = hash(n) < .5 ? 1 : -1, X = 640 + d * (u - .5) * (v.w + 300), Y = 480 - v.h * (.36 - hash(n + 5) * .1) + Math.sin(u * 5) * 26; for (const [ox, oy, k] of [[0, 0, 'fighter'], [-70, 36, 'interceptor']]) ship(c, k, RIVAL[kind], X + ox * d, Y + oy, d > 0 ? .06 : Math.PI - .06, 34, t, n + ox, .75); }
    // esquadra: fica do lado oposto ao planeta; no celular em pé, embaixo
    const s = right ? 1 : -1, bx = tall ? 640 : 640 - s * Math.min(v.w / 2 - 235, 610), by = tall ? 480 + v.h * .33 : 640, z = tall ? 1.9 : 1, a = tall ? -Math.PI / 2 : right ? -.55 : Math.PI + .55;
    for (const [i, cls, ox, oy, q] of [[0, 'destroyer', 0, 0, 118], [1, 'fighter', -128, 74, 78], [2, 'interceptor', 34, 152, 70]]) {
      const w = t * .7 + i * 2.1, x = bx + (ox * s + Math.sin(w) * 9) * (tall ? 1.7 : 1), y = by + (oy + Math.cos(w * .83) * 11) * (tall ? 1.7 : 1); ship(c, cls, kind, x, y, a + Math.sin(w * .6) * .05, q * z, t, i * 9);
    }
  }, { ship });
})();

/* Fundo das telas fora da batalha. O planeta muda a cada visita; no menu aparecem também as naves.
   Pausa quando a abertura ou a história cobrem tudo, e fica mais leve em aparelho lento. */
const Backdrop = (() => {
  const cv = document.getElementById('back'), c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'cosmarium-planeta';
  const LEVELS = [[1.5, 1], [.75, 1], [.6, 2], [1, 0]]; // resolução e a cada quantos quadros desenha (0 = parado)
  let last = null; try { last = localStorage.getItem(KEY); } catch {}
  const pool = Scenery.KINDS.filter(k => k !== last), kind = pool[Math.floor(Math.random() * pool.length)]; try { localStorage.setItem(KEY, kind); } catch {}
  let mode = 'home', dirty = true, level = 0, tick = 0, prev = 0, slow = 0, seen = 0;
  const covered = () => document.querySelector('#intro:not(.back):not(.out), #story:not(.out), #finale:not(.out)');
  function frame(now) {
    requestAnimationFrame(frame); const dt = now - prev; prev = now;
    if (mode === 'battle' || covered()) { if (mode !== 'battle') Sound.hush(); seen = -30; slow = 0; return; }
    if (dt < 400 && ++seen > 0) { slow += dt > 30; if (seen >= 90) { if (slow > 60 && level < 3) { level++; dirty = true; } seen = slow = 0; } }
    const [res, every] = LEVELS[level], still = calm.matches || !every, home = mode === 'home';
    if (!dirty && (still || ++tick % (home ? every : every * 2))) return;
    const d = Math.min(res, (window.devicePixelRatio || 1) * (res < 1 ? res : 1)), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const k = Math.min(w / 1280, h / 960), v = { w: w / k, h: h / k }, t = still ? 48.5 : now / 1000 + 40;
    // as naves são imagens: enquanto não carregam, desenha de novo no quadro seguinte
    dirty = !['destroyer', 'fighter', 'interceptor'].every(s => Art.shipImage(s, kind).complete);
    c.setTransform(k, 0, 0, k, w / 2 - 640 * k, h / 2 - 480 * k);
    if (home && !still) Sound.space(Scenery.passing(kind, t, v));
    if (home) MenuSky(c, kind, t, v); else { Scenery.get(kind)(c, t, v); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(3,8,18,.35)'; c.fillRect(0, 0, w, h); }
  }
  addEventListener('resize', () => { dirty = true; }); requestAnimationFrame(frame);
  return { kind, show(name) { const m = ['home', 'battle'].includes(name) ? name : 'other'; if (m !== mode) { mode = m; dirty = true; } }, debug: () => ({ kind, mode, level }) };
})();
