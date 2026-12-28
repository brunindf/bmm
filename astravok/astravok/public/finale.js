/* Fim da batalha: o planeta em disputa resiste ou é conquistado, nas cores de quem venceu.
   Tudo depende só do tempo, então pular, parar ou reabrir nunca deixa a cena pela metade. */
const Finale = (() => {
  const TAU = Math.PI * 2, R = 205, Y = -120, cl = v => Math.max(0, Math.min(1, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  const rnd = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join();
  const NAME = r => Rules.RACES[r].name, SIZE = { interceptor: 74, fighter: 80, frigate: 92, cruiser: 98, destroyer: 106 };
  const globes = {};
  let cur = null;

  function words({ side, winner, races, scene }) {
    const def = races.indexOf(scene), mine = side === def, foe = NAME(races[1 - def]), p = NAME(scene);
    if (winner < 0) return ['Ninguém venceu em ' + p, 'As duas frotas recuam. O planeta segue em disputa.'];
    if (winner === def) return mine ? [p + ' está a salvo!', 'Você defendeu seu planeta.'] : [p + ' resistiu', 'Seu ataque foi repelido.'];
    return mine ? [p + ' caiu', foe + ' conquistou seu planeta.'] : [p + ' foi conquistado!', 'Sua frota tomou o planeta inimigo.'];
  }

  function build(o) { // o roteiro: quem entra, quem atira e quando
    const def = o.races.indexOf(o.scene), att = 1 - def, kind = o.winner < 0 ? 'draw' : o.winner === def ? 'held' : 'fallen', ships = [], ev = [];
    const SLOT = { [att]: [[-255, 70], [-195, 195], [-320, -60]], [def]: [[255, 45], [190, 180], [320, -90]] };
    for (const s of [att, def]) o.ships.filter(q => q.side === s && (q.alive || s !== o.winner)).slice(0, 3).forEach((q, i) => ships.push({ ...q, i, d: s === att ? -1 : 1, at: SLOT[s][i], out: null, front: null }));
    const A = ships.filter(s => s.side === att), D = ships.filter(s => s.side === def), shot = (t, from, to, more) => ev.push({ t, from, to, race: o.races[from.side], ...more });
    const lose = (list, by, t0) => list.forEach((s, i) => { const t = t0 + i * .42; shot(t, by[i % by.length], { x: s.at[0], y: s.at[1] }); s.out = t + .16; s.flee = s.alive; if (!s.alive) ev.push({ t: s.out, boom: 1, x: s.at[0], y: s.at[1], r: 74 }); });
    const alive = l => { const a = l.filter(s => s.alive); return a.length ? a : l.slice(0, 1).map(s => (s.alive = true, s)); }, front = (l, t) => alive(l).forEach((s, i, a) => { s.front = [a.length === 1 ? 0 : a.length === 2 ? [-75, 75][i] : [0, -135, 135][i], a.length === 3 && !i ? 152 : 178]; s.go = t; });
    let title, end, tail = {};
    if (kind === 'held') { // o escudo do planeta segura o ataque e os defensores varrem os invasores
      A.forEach((s, i) => [1.1, 1.75].forEach((t, k) => { const a = Math.atan2(s.at[1] - Y, s.at[0]) + (rnd(i * 3 + k) - .5) * .5; shot(t + i * .2, s, { x: Math.cos(a) * R * 1.17, y: Y + Math.sin(a) * R * 1.17 }, { dome: a }); }));
      lose(A, alive(D), 2.5); front(D, 4); title = 4.4; end = 9.2; tail = { wave: 3.9 };
    } else if (kind === 'fallen') { // caem os defensores, o escudo quebra e a cor do vencedor toma o planeta
      lose(D, alive(A), 1.1); const w = alive(A);
      for (let i = 0; i < 9; i++) { const a = rnd(i + 20) * TAU, r = Math.sqrt(rnd(i + 40)) * R * .72, p = { x: Math.cos(a) * r, y: Y + Math.sin(a) * r }; if (i < 3) { const s = w[i % w.length], b = Math.atan2(s.at[1] - Y, s.at[0]); shot(2.45 + i * .22, s, { x: Math.cos(b) * R * 1.17, y: Y + Math.sin(b) * R * 1.17 }, { dome: b }); } else { shot(2.6 + i * .2, w[i % w.length], p); ev.push({ t: 2.76 + i * .2, boom: 1, x: p.x, y: p.y, r: 34 }); } }
      front(w, 4.9); title = 5.4; end = 10.2; tail = { crack: 3.05, take: 4.5 };
    } else { // empate: as duas frotas se destroem ou recuam
      const n = Math.min(A.length, D.length); for (let i = 0; i < n; i++) { shot(1.2 + i * .35, A[i], { x: D[i].at[0], y: D[i].at[1] }); shot(1.3 + i * .35, D[i], { x: A[i].at[0], y: A[i].at[1] }); }
      for (const s of ships) { s.out = 1.5 + s.i * .35 + (s.side === def ? .1 : 0); s.flee = s.alive; if (!s.alive) ev.push({ t: s.out, boom: 1, x: s.at[0], y: s.at[1], r: 74 }); }
      title = 3.4; end = 8;
    }
    return { ...o, def, att, kind, all: ships, ev, title, end, ...tail };
  }

  function place(s, t) { // posição e rumo da nave no instante t; null quando já não existe
    const [sx, sy] = s.at, d = s.d, k = sm(0, 1.1 + s.i * .1, t), bob = Math.sin(t * 1.3 + s.i * 2 + d) * 5;
    let x = mix(sx + d * 560, sx, k), y = mix(sy + 170, sy, k) + bob, a = Math.atan2(Y - sy, -sx) * .6 + (d > 0 ? Math.PI * .4 * -1 : 0);
    if (d > 0) a = Math.PI - .15; else a = -.35;
    if (s.out !== null && t > s.out) { if (!s.flee) return null; const u = t - s.out - .1, q = Math.max(0, u); x += d * (q * 60 + q * q * 190); y += q * q * 46; a += (d > 0 ? -1 : 1) * (Math.PI - .1) * sm(0, .55, q); if (q > 2.6) return null; }
    if (s.front && t > s.go) { const u = sm(0, 1.4, t - s.go), v = Math.sin(u * Math.PI); x = mix(x, s.front[0], u); y = mix(y, s.front[1], u) + v * 45; a = mix(a, d > 0 ? Math.PI * 1.5 : -Math.PI / 2, sm(.15, 1, u)); }
    return { x, y, a };
  }

  function draw(c, o, t, v) {
    const D = Art.PAL[o.races[o.def]], A = Art.PAL[o.races[o.att]], glow = (x, y, r, col, al) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    c.save(); c.translate(-640, -480); Scenery.get(o.scene).back(c, t + 40, { w: v.w + 60, h: v.h + 60 }); c.restore();
    const shake = o.ev.reduce((m, e) => e.boom && t > e.t && t < e.t + .4 ? Math.max(m, (1 - (t - e.t) / .4) * e.r / 12) : m, 0), z = 1 + .05 * sm(0, o.end, t);
    c.save(); c.scale(z, z); c.translate(Math.sin(t * 91) * shake, Math.cos(t * 77) * shake);
    // cor do dono do planeta atrás dele
    const take = o.take ? sm(o.take, o.take + 1.5, t) : 0, own = take > .5 ? A : D; glow(0, Y, R * 2.3, rgb(own.ui), .2 * (o.kind === 'draw' ? .5 : take > .5 ? take : 1 - take));
    Scenery.ring(o.scene, c, 0, Y, R, t, false); globes[o.scene](c, 0, Y, R, .2 + t * .012);
    c.save(); c.beginPath(); c.arc(0, Y, R, 0, TAU); c.clip();
    if (take > 0) { // a cor do conquistador se espalha a partir do ponto de impacto
      const px = -R * .6, py = Y + R * .35, r = take * R * 2.3; c.globalCompositeOperation = 'color'; c.globalAlpha = .82; c.fillStyle = A.ui; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .16; c.fill(); c.globalAlpha = 1 - take; c.strokeStyle = A.lite; c.lineWidth = 9; c.beginPath(); c.arc(px, py, r, 0, TAU); c.stroke();
    }
    if (o.kind === 'draw') { const q = sm(2, 3.4, t); for (const op of ['color', 'lighter']) for (const [p, s] of [[A, -1], [D, 1]]) { c.globalCompositeOperation = op; const g = c.createLinearGradient(s * R, 0, 0, 0); g.addColorStop(0, `rgba(${rgb(p.ui)},${(op === 'color' ? 1 : .4) * q * (.8 + .2 * Math.sin(t * 3 + s))})`); g.addColorStop(1, `rgba(${rgb(p.ui)},0)`); c.fillStyle = g; c.fillRect(s < 0 ? -R : 0, Y - R, R, R * 2); } }
    c.restore(); Scenery.ring(o.scene, c, 0, Y, R, t, true);
    // escudo do planeta
    const broken = o.crack && t > o.crack, dome = o.kind === 'draw' ? 1 - sm(1.4, 2.4, t) : 1, r2 = R * 1.17;
    if (!broken && dome > 0) {
      const hold = o.wave ? sm(o.wave, o.wave + .5, t) : 0, g = c.createRadialGradient(0, Y, R * .9, 0, Y, r2); g.addColorStop(0, `rgba(${rgb(D.lite)},0)`); g.addColorStop(1, `rgba(${rgb(D.lite)},${.2 + .14 * hold})`);
      c.globalAlpha = dome * sm(.1, .9, t); c.fillStyle = g; c.beginPath(); c.arc(0, Y, r2, 0, TAU); c.fill(); c.strokeStyle = D.lite; c.lineWidth = 1.5 + 1.5 * hold; c.globalAlpha *= .6 + .15 * Math.sin(t * 4); c.stroke(); c.globalAlpha = 1;
      for (const e of o.ev) if (e.dome !== undefined && t > e.t && t < e.t + .7) { const u = (t - e.t) / .7; c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 6 * (1 - u) + 1; c.beginPath(); c.arc(0, Y, r2, e.dome - .12 - u * .5, e.dome + .12 + u * .5); c.stroke(); c.globalAlpha = 1; glow(e.to.x, e.to.y, 40, rgb(D.lite), .8 * (1 - u)); }
    } else if (broken && t < o.crack + 1.3) { const u = (t - o.crack) / 1.3; c.fillStyle = D.lite; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, q = r2 + u * (60 + rnd(i) * 190), x = Math.cos(a) * q, y = Y + Math.sin(a) * q; c.save(); c.globalAlpha = (1 - u) * .8; c.translate(x, y); c.rotate(a + u * 5 * (rnd(i + 9) - .5)); c.beginPath(); c.moveTo(-9, -7); c.lineTo(8, -2); c.lineTo(-3, 9); c.fill(); c.restore(); } }
    if (o.wave && t > o.wave) for (const w of [0, .35]) { const u = (t - o.wave - w) / 1.7; if (u > 0 && u < 1) { c.globalAlpha = 1 - u; c.strokeStyle = D.lite; c.lineWidth = 12 * (1 - u) + 1; c.beginPath(); c.arc(0, Y, r2 + u * 520, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    // festa nas cores de quem venceu
    if (o.kind !== 'draw' && t > o.title) for (let i = 0; i < 11; i++) {
      const P = o.kind === 'held' ? D : A, u = (t - o.title - i * .42) / 1.2; if (u < 0 || u > 1) continue; const a = -Math.PI * rnd(i + 60), x = Math.cos(a) * (R + 95 + rnd(i) * 90), y = Y + Math.sin(a) * (R + 40 + rnd(i + 4) * 60); c.fillStyle = i % 3 ? P.lite : '#fff';
      for (let j = 0; j < 22; j++) { const b = j / 22 * TAU, q = 74 * (1 - Math.pow(1 - u, 3)) * (.55 + rnd(i * 30 + j) * .45); c.globalAlpha = 1 - u; c.fillRect(x + Math.cos(b) * q - 1.7, y + Math.sin(b) * q + u * u * 24 - 1.7, 3.4, 3.4); } c.globalAlpha = 1;
    }
    for (const s of o.all) { const p = place(s, t); if (p) MenuSky.ship(c, s.cls, o.races[s.side], p.x, p.y, p.a, SIZE[s.cls], t, s.i * 7 + s.side); }
    for (const e of o.ev) {
      const u = t - e.t; if (u < 0) continue;
      if (e.boom) { const f = u / .9; if (f > 1) continue; const r = e.r * (1 - Math.pow(1 - Math.min(1, f * 1.6), 3)) + 1, g = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, r); g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(.5, 'rgba(255,160,40,.7)'); g.addColorStop(1, 'rgba(200,40,0,0)'); c.globalAlpha = 1 - f; c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y, r, 0, TAU); c.fill(); for (let j = 0; j < 14; j++) { const a = rnd(j + e.t) * TAU, q = r * (.6 + rnd(j + 7) * 1.1); c.fillStyle = j % 3 ? '#ffb330' : '#aaa'; c.fillRect(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q, 4, 4); } c.globalAlpha = 1; }
      else if (u < .3) { const p = place(e.from, e.t); if (!p) continue; const P = Art.PAL[e.race], h = Math.min(1, u / .14), b = cl((u - .12) / .18), at = k => [mix(p.x, e.to.x, k), mix(p.y, e.to.y, k)]; c.lineCap = 'round'; for (const [w, col, al] of [[9, P.ui, .45], [3, '#fff', 1]]) { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...at(b)); c.lineTo(...at(h)); c.stroke(); } c.globalAlpha = 1; }
    }
    c.restore();
  }

  function stop() { if (!cur) return; const q = cur; cur = null; cancelAnimationFrame(q.raf); removeEventListener('keydown', q.key, true); q.e.remove(); }
  function play(info, done) {
    stop(); const o = build(info), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, [h, p] = words(info), win = o.kind === 'draw' ? null : o.races[info.winner];
    globes[o.scene] = globes[o.scene] || Scenery.globe(o.scene, 420);
    const e = document.createElement('div'); e.id = 'finale'; e.innerHTML = '<canvas aria-hidden="true"></canvas><div class="seal"></div><div class="cap" role="status"><h1></h1><p></p></div><button class="skip"></button>';
    const cv = e.querySelector('canvas'), c = cv.getContext('2d'), seal = e.querySelector('.seal'), cap = e.querySelector('.cap'), skip = e.querySelector('.skip');
    if (win) { seal.innerHTML = Art.emblem(win); e.style.setProperty('--f', Art.PAL[win].uiText); }
    skip.textContent = calm ? 'Continuar' : 'Pular'; document.body.insertBefore(e, document.getElementById('sound'));
    const q = cur = { e, raf: 0 }, heard = new Set(), once = (k, f) => { if (!heard.has(k)) { heard.add(k); f(); } }; let t = calm ? o.title + 2.2 : 0, last = 0, res = 1.5, slow = 0, n = 0, said = false;
    const leave = () => { if (cur !== q) return; removeEventListener('keydown', q.key, true); e.classList.add('out'); skip.onclick = null; done(); setTimeout(() => { if (cur === q) stop(); else e.remove(); }, 900); };
    q.key = ev => { if (ev.repeat || document.querySelector('#vol.on') || ev.target.closest('#sound, #vol') || !['Escape', 'Enter', ' '].includes(ev.key)) return; ev.preventDefault(); ev.stopPropagation(); leave(); };
    addEventListener('keydown', q.key, true); skip.onclick = leave;
    function frame(now) {
      q.raf = requestAnimationFrame(frame); const dt = last ? (now - last) / 1000 : 0; last = now; if (!calm) t = q.hold ?? t + Math.min(.1, dt);
      if (res > .7 && dt < .4) { slow += dt > .034; if (++n >= 45) { if (slow > 30) res = .7; n = slow = 0; } } // aparelho lento: imagem mais leve
      const d = Math.min(res, (window.devicePixelRatio || 1) * (res < 1 ? res : 1)), w = Math.round(cv.clientWidth * d), hh = Math.round(cv.clientHeight * d); if (!w || !hh) return; if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      const k = Math.min(w / 800, hh / 900); c.setTransform(k, 0, 0, k, w / 2, hh / 2); draw(c, o, t, { w: w / k, h: hh / k }); e.style.setProperty('--fk', k / d);
      const a = sm(o.title, o.title + .8, t); cap.style.opacity = a; cap.style.translate = `0 ${(1 - a) * 18}px`; seal.style.opacity = a * .95; seal.style.scale = 1.25 - .25 * a;
      if (t >= o.title && !said) { said = true; cap.firstChild.textContent = h; cap.lastChild.textContent = p; Sound.play(o.kind === 'draw' ? 'even' : info.winner === info.side ? 'win' : 'lose'); }
      if (!calm) { o.ev.forEach((x, i) => { if (t >= x.t) once(i, () => Sound.play(x.boom ? 'boom' : 'laser')); }); if (o.crack && t > o.crack) once('c', () => Sound.play('crash')); if (o.wave && t > o.wave) once('w', () => Sound.play('pulse')); if (o.take && t > o.take) once('k', () => Sound.play('warp')); if (t >= o.end) leave(); }
    }
    q.raf = requestAnimationFrame(frame); q.info = o;
  }
  return { play, stop, words, hold(t) { if (cur) cur.hold = t; }, get on() { return !!cur; }, debug: () => cur && cur.info };
})();
