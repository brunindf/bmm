/* Abertura: salto espacial, perseguição, explosão e a assinatura se formando dos destroços. */
const Intro = (() => {
  const END = 7.6, HIT = 2.5, TAU = Math.PI * 2;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - clamp(v), 3), smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const box = document.getElementById('intro');

  function textLayer(k) { // assinatura desenhada uma vez, em aço, no quadro de 1280x960
    const t = document.createElement('canvas'); t.width = 1280 * k; t.height = 480 * k;
    const g = t.getContext('2d'); g.scale(k, k); g.textAlign = 'center'; g.lineJoin = 'miter'; g.miterLimit = 3;
    g.font = '330px "Squada One"';
    for (const [w, s] of [[44, '#1f2630'], [32, '#4a5666'], [16, '#fff'], [5, '#000']]) { g.lineWidth = w; g.strokeStyle = s; g.strokeText('BMM', 640, 380); }
    const f = g.createLinearGradient(0, 160, 0, 380); f.addColorStop(0, '#8ea3bd'); f.addColorStop(.5, '#3c4858'); f.addColorStop(.51, '#141a22'); f.addColorStop(1, '#46566b');
    g.fillStyle = f; g.fillText('BMM', 640, 380); return t;
  }
  function targets() {
    const t = document.createElement('canvas'); t.width = 1280; t.height = 480; const g = t.getContext('2d', { willReadFrequently: true });
    g.font = '330px "Squada One"'; g.textAlign = 'center'; g.fillText('BMM', 640, 380);
    const d = g.getImageData(0, 0, 1280, 480).data, out = [];
    for (let y = 0; y < 480; y += 9) for (let x = 0; x < 1280; x += 9) if (d[(y * 1280 + x) * 4 + 3] > 128) out.push([x - 640, y - 270]);
    return out;
  }

  // back: quem já viu a abertura entra direto. next recebe 'enter' (entrou direto), 'skip' (pulou) ou 'end'
  function play(sfx, back, next) {
    const cv = box.querySelector('canvas'), c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W, H, k, layer, parts = [], stars = [], start = null, raf = 0, over = false, fired = new Set();
    document.body.classList.add('opening');
    const once = (n, f) => { if (!fired.has(n)) { fired.add(n); f(); } };
    function size() { const d = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; k = Math.min(W / 1280, H / 960); if (document.fonts.check('20px "Squada One"')) layer = textLayer(Math.max(.5, k)); }
    for (let i = 0; i < 420; i++) stars.push({ a: Math.random() * TAU, r: .08 + Math.random() * .92, z: Math.random(), h: Math.random() });
    const race = ['thalur', 'kharg', 'sylvar', 'ignath'];

    // rota das naves: três caçadoras atrás de uma fugitiva, que é atingida no centro
    const lead = t => ({ x: -900 + 900 * Math.pow(clamp(t / HIT), .9), y: 190 * Math.sin(clamp(t / HIT) * Math.PI) * -1 });
    const wing = (t, i) => { const u = (t - .9 - i * .14) / 3.6; return { x: -900 + 1900 * u, y: [-150, 40, 190][i] * (1 - .25 * u) + Math.sin(u * 5 + i) * 46 }; };
    function ship(cls, r, p, q, s, glow) {
      const im = Art.shipImage(cls, r), a = Math.atan2(q.y - p.y, q.x - p.x); if (!im.complete) return;
      c.save(); c.translate(p.x, p.y); c.rotate(a);
      const g = c.createLinearGradient(-s * .35, 0, -s * 2.6, 0); g.addColorStop(0, glow); g.addColorStop(1, 'transparent'); c.fillStyle = g;
      c.beginPath(); c.moveTo(-s * .35, -s * .1); c.lineTo(-s * 2.6, 0); c.lineTo(-s * .35, s * .1); c.fill();
      c.rotate(Math.PI / 2); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore();
    }
    function frame(now) {
      if (start === null) start = now;
      const t = (now - start) / 1000; raf = requestAnimationFrame(frame);
      const zoom = 1 + smooth((t - 6.7) / 2.2) * .5, shake = t > HIT && t < HIT + .6 ? (1 - (t - HIT) / .6) * 13 : 0;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.setTransform(k * zoom, 0, 0, k * zoom, W / 2 + (Math.random() - .5) * shake * k, H / 2 + (Math.random() - .5) * shake * k);

      // estrelas: riscos no salto, depois deriva calma
      const speed = 1 - smooth((t - .5) / 1.3), trav = t < 1.8 ? 1.6 * t - .3 * t * t : 1.6 * 1.8 - .3 * 3.24 + (t - 1.8) * .035, far = Math.hypot(W, H) / k * .62; c.lineCap = 'round';
      for (const s of stars) {
        const z = (s.z + trav * .55) % 1, r = s.r * far * z * z + 20, l = 1 + speed * 190 * z, x = Math.cos(s.a), y = Math.sin(s.a);
        c.strokeStyle = s.h < .15 ? '#9cc8ff' : s.h > .9 ? '#ffd9a0' : '#fff'; c.globalAlpha = clamp(z * 1.6) * .85 * clamp((1 - z) * 10); c.lineWidth = .7 + z * 1.7;
        c.beginPath(); c.moveTo(x * r, y * r); c.lineTo(x * (r + l), y * (r + l)); c.stroke();
      }
      c.globalAlpha = 1; once('warp', () => sfx('warp'));

      if (t < HIT) ship('frigate', race[1], lead(t), lead(t + .03), 104, '#ff6a58');
      for (let i = 0; i < 3; i++) if (t > .4 && t < 4.8) ship(['interceptor', 'fighter', 'interceptor'][i], ['thalur', 'sylvar', 'thalur'][i], wing(t, i), wing(t + .03, i), [92, 104, 92][i], i === 1 ? '#93e650' : '#6cc0ff');
      for (const [at, i] of [[1.35, 0], [1.6, 2], [1.85, 1], [2.05, 0]]) { // tiros que passam raspando
        const u = (t - at) / .2; if (u < 0 || u > 1.4) continue; once('l' + at, () => sfx('laser'));
        const a = wing(at, i), b = lead(at + .1), m = (n, o) => a[n] + (b[n] + (n === 'y' ? [60, -70, 50][i] : 0) - a[n]) * o * 1.5;
        for (const [w, col] of [[9, 'rgba(40,220,80,.35)'], [3, '#d5ffda']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(m('x', Math.max(.12, u - .45)), m('y', Math.max(.12, u - .45))); c.lineTo(m('x', u + .12), m('y', u + .12)); c.stroke(); }
      }
      if (t > 2.05 && t < HIT) { const u = (t - 2.05) / (HIT - 2.05), a = wing(2.05, 1), g = c.createRadialGradient(0, 0, 0, 0, 0, 26); once('tp', () => sfx('launch')); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#48b4ff'); g.addColorStop(1, 'transparent'); c.save(); c.translate(a.x * (1 - u), a.y * (1 - u)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.restore(); }

      if (t >= HIT) {
        const u = t - HIT; once('boom', () => sfx('boom'));
        for (const [d, sp, w] of [[0, 1000, 16], [.16, 620, 7]]) { const v = u - d; if (v > 0 && v < 1.5) { c.globalAlpha = 1 - v / 1.5; c.strokeStyle = '#bfe2ff'; c.lineWidth = w * (1 - v / 1.6); c.beginPath(); c.ellipse(0, 0, sp * ease(v / 1.5), sp * .36 * ease(v / 1.5), -.18, 0, TAU); c.stroke(); } }
        if (u < 1.2) { const r = 60 + 430 * ease(u / .9), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(.35, 'rgba(255,190,80,.85)'); g.addColorStop(.7, 'rgba(220,70,10,.35)'); g.addColorStop(1, 'transparent'); c.globalAlpha = 1 - u / 1.2; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
        // brilho atrás do nome
        { const g = c.createRadialGradient(0, -40, 0, 0, -40, 620); g.addColorStop(0, 'rgba(60,120,230,.42)'); g.addColorStop(1, 'transparent'); c.globalAlpha = smooth((u - 1) / 1.4); c.fillStyle = g; c.fillRect(-640, -660, 1280, 1240); }
        // destroços que voltam e formam as letras
        const solid = smooth((u - 1.9) / .6);
        if (solid < 1) for (const p of parts) {
          const o = ease(u / .8), b = smooth((u - .55 - p.d) / 1.15), sx = Math.cos(p.a) * p.r * o, sy = Math.sin(p.a) * p.r * .7 * o, x = sx + (p.x - sx) * b, y = sy + (p.y - sy) * b;
          c.globalAlpha = 1 - solid; c.fillStyle = b > .6 ? '#dcecff' : p.c; const s = p.s * (1 + (1 - b) * .6); c.fillRect(x - s / 2, y - s / 2, s, s);
        }
        if (layer && solid > 0) {
          c.globalAlpha = solid; c.drawImage(layer, -640, -270, 1280, 480); once('shine', () => sfx('shine'));
          const v = (u - 2.4) / .9; if (v > 0 && v < 1) { // reflexo passando pelo metal
            const x = -460 + 920 * v; c.save(); c.globalAlpha = .75 * Math.sin(v * Math.PI); c.globalCompositeOperation = 'overlay'; const g = c.createLinearGradient(x - 90, 0, x + 90, 40); g.addColorStop(0, 'transparent'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.beginPath(); c.rect(-460, -130, 920, 260); c.clip(); c.fillRect(-460, -130, 920, 260); c.restore();
          }
        }
        const s = smooth((u - 1.7) / .8); c.globalAlpha = s; c.fillStyle = '#e8f1ff'; c.font = '58px "Squada One"'; c.textAlign = 'center'; c.fillText('Desenvolvido por:', 0, -176 + (1 - s) * 22);
        // nave em órbita, saindo por baixo do nome
        const w = clamp((u - 2.3) / 2.2); if (w > 0 && w < 1) { const f = q => ({ x: -760 + 1520 * q, y: 205 + Math.sin(q * Math.PI) * 45 }); c.globalAlpha = 1; ship('interceptor', 'thalur', f(w), f(w + .01), 70, '#6cc0ff'); }
        c.globalAlpha = 1;
        if (u < .22) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(255,255,255,${.85 * (1 - u / .22)})`; c.fillRect(0, 0, W, H); }
      }
      if (calm ? t > 2.5 + HIT + 2.6 : t > END) leave('end');
    }
    function leave(how) {
      if (over) return; over = true; next(how); box.classList.add('out');
      removeEventListener('keydown', key); setTimeout(() => { cancelAnimationFrame(raf); removeEventListener('resize', size); box.remove(); }, 1500);
    }
    function key(e) { if (e.key === 'Escape' && !e.repeat && !document.querySelector('#vol.on')) leave('skip'); }
    const run = () => document.fonts.load('20px "Squada One"', 'BMM').catch(() => {}).then(() => {
      size();
      parts = targets().map(([x, y]) => ({ x, y, a: Math.random() * TAU, r: 120 + Math.random() * 560, d: Math.random() * .3, s: 3 + Math.random() * 5, c: ['#ffd98a', '#ff9a3c', '#ff5a2a', '#cfd6e0'][Math.floor(Math.random() * 4)] }));
      raf = requestAnimationFrame(n => { start = calm ? n - (HIT + 2.6) * 1000 : n; frame(n); }); // sem movimento: mostra só a assinatura
    });

    // O navegador só libera som depois de um gesto. Na primeira visita, se ainda não liberou, espera o
    // clique e só então começa, para a música entrar junto. Nas outras, a tela de entrada leva direto ao menu.
    const gate = document.getElementById('gate'), go = document.getElementById('gateGo'), skip = box.querySelector('.skip'); let used = false;
    gate.querySelector('span').innerHTML = Art.ship('interceptor', 'thalur');
    function open() {
      if (used) return; used = true;
      Sound.wake().then(() => { gate.remove(); box.classList.remove('back'); box.classList.add('go'); addEventListener('resize', size); addEventListener('keydown', key); skip.onclick = () => leave('skip'); run(); });
    }
    if (back) {
      box.classList.add('back', 'wait'); go.textContent = 'Entrar no jogo';
      go.onclick = () => { if (!used) { used = true; Sound.wake(); leave('enter'); } }; document.getElementById('gateSee').onclick = open; go.focus({ focusVisible: false }); return;
    }
    gate.onclick = open;
    if (!Sound.on) open(); else Sound.wake().then(ok => { if (ok) open(); else { box.classList.add('wait'); go.focus({ focusVisible: false }); } });
  }
  return { play };
})();
