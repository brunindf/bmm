/* Tela de batalha: planejamento das ordens e animação das rodadas. */
const Battle = (() => {
  const R = Rules, $ = id => document.getElementById(id), TAU = Math.PI * 2;
  const canvas = $('space'), c = canvas.getContext('2d');
  let api, side = 0, races = [], ships = [], orders = {}, round = 0, mode = 'idle';
  let sel = null, step = 'pick', dest = null, slot = -1, mouse = { x: 640, y: 480 }, sent = false;
  let tl = null, t0 = 0, played = null, scale = 1, raf = 0, mapK = 1;

  /* Cada jogador vê a própria frota no alto, à esquerda. O mapa do servidor é um só, então para
     o lado 1 tudo que chega e tudo que sai é girado 180 graus aqui (e em nenhum outro lugar). */
  const flipXY = (o, x, y) => { if (typeof o[x] === 'number') o[x] = R.W - o[x]; if (typeof o[y] === 'number') o[y] = R.H - o[y]; };
  function flipShip(s) { const o = { ...s }; flipXY(o, 'x', 'y'); if (o.a !== undefined) o.a += Math.PI; return o; }
  function flipOrders(all) { const out = {}; for (const k in all) { const o = out[k] = { ...all[k] }; flipXY(o, 'x', 'y'); flipXY(o, 'tx', 'ty'); } return out; }
  function flipTimeline(t) {
    return { ...t,
      ships: t.ships.map(k => { const o = { ...k }; flipXY(o, 'sx', 'sy'); flipXY(o, 'ex', 'ey'); o.a0 += Math.PI; if (o.a !== undefined) o.a += Math.PI; return o; }),
      shots: t.shots.map(k => { const o = { ...k, dx: -k.dx, dy: -k.dy }; flipXY(o, 'sx', 'sy'); return o; }),
      hits: t.hits.map(k => { const o = { ...k }; flipXY(o, 'x', 'y'); return o; }), booms: t.booms.map(k => { const o = { ...k }; flipXY(o, 'x', 'y'); return o; }) };
  }
  const sendOrders = final => api.send({ t: 'orders', round, orders: side ? flipOrders(orders) : orders, final });
  let names = ['', ''], touch = 1; // touch: folga extra para o dedo em telas pequenas

  const color = s => Art.PAL[races[s]];
  const mine = () => ships.filter(s => s.side === side && s.alive);
  const done = s => orders[s.id] !== undefined;
  const hint = t => { $('battleHint').textContent = t; };
  const near = (a, x, y, r) => Math.hypot(a.x - x, a.y - y) <= r;

  /* ---------- fundo ---------- */
  function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }
  /* Cenário animado, em um canvas próprio atrás de tudo e do tamanho da janela.
     Se o aparelho não der conta, a qualidade cai sozinha: menos resolução, depois menos quadros
     e, por fim, imagem parada. */
  const sky = $('sky'), g = sky.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const LEVELS = [{ res: 1.5, every: 1 }, { res: 0.75, every: 1 }, { res: 0.6, every: 2 }, { res: 1, every: 0 }];
  let scene = null, quality = 0, skyDirty = true, tick = 0, prev = 0, slow = 0, seen = 0;
  function setScene(k) { if (k && k !== scene && Scenery.KINDS.includes(k)) { Scenery.get(k); scene = k; skyDirty = true; seen = -20; } }
  function drawSky(now) {
    if (!scene) return;
    const dt = now - prev; prev = now;
    if (dt < 400 && ++seen > 0) { slow += dt > 30 ? 1 : 0; if (seen >= 90) { if (slow > 60 && quality < 3) { quality++; skyDirty = true; } seen = slow = 0; } }
    const q = LEVELS[quality], still = calm.matches || !q.every;
    if (!skyDirty && (still || ++tick % q.every)) return;
    const d = Math.min(q.res, (window.devicePixelRatio || 1) * (q.res < 1 ? q.res : 1)), w = Math.round(sky.clientWidth * d), h = Math.round(sky.clientHeight * d); if (!w || !h) return;
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
    skyDirty = false; const k = mapK * d;
    g.setTransform(k, 0, 0, k, w / 2 - R.W / 2 * k, h / 2 - R.H / 2 * k);
    const v = { w: w / k, h: h / k }, t = still ? 53.3 : now / 1000 + 40;
    Scenery.get(scene)(g, t, v); if (!still) Sound.space(Scenery.passing(scene, t, v));
  }
  function resize(k) {
    touch = matchMedia('(pointer: coarse)').matches ? Math.max(1, 0.6 / k) : 1;
    scale = Math.min(3, k * (window.devicePixelRatio || 1));
    canvas.width = Math.round(R.W * scale); canvas.height = Math.round(R.H * scale); mapK = k; skyDirty = true;
  }

  /* ---------- desenho ---------- */
  function drawShip(s, x, y, a, o = {}) {
    const p = R.SHIPS[s.cls].size;
    c.save(); c.translate(x, y); c.globalAlpha = o.alpha ?? 1;
    if (o.engine) {
      c.save(); c.rotate(a); const l = 16 + Math.random() * 12, g = c.createLinearGradient(-p * 0.4, 0, -p * 0.4 - l, 0);
      g.addColorStop(0, color(s.side).lite); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(-p * 0.4 - l, -5, l, 10); c.restore();
    }
    c.save(); c.rotate(a + Math.PI / 2);
    const im = Art.shipImage(s.cls, races[s.side]);
    if (im.complete) c.drawImage(im, -p / 2, -p / 2, p, p);
    c.restore();
    if (o.shield) { c.strokeStyle = '#bfe6ff'; c.lineWidth = 2.5; c.fillStyle = 'rgba(130,200,255,.14)'; c.beginPath(); c.arc(0, 0, p * 0.62, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }
  function bar(s, x, y, hp, full) {
    const col = color(s.side), w = full ? 76 : 48, h = full ? 10 : 4, top = y + 42;
    c.fillStyle = '#333'; c.fillRect(x - w / 2, top, w, h);
    c.fillStyle = col.bar; c.fillRect(x - w / 2, top, w * hp / R.SHIPS[s.cls].hp, h);
    if (full) { c.fillStyle = col.uiText; c.font = '18px "Noto Sans"'; c.textAlign = 'center'; c.fillText(Math.round(hp), x, top + 28); }
  }
  function moveMark(x, y, col) { c.strokeStyle = col; c.lineWidth = 1.5; for (const r of [18, 7]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } }
  function aimMark(x, y, col) {
    c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); c.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + dx * 7, y + dy * 7); c.lineTo(x + dx * 22, y + dy * 22); } c.stroke();
  }
  function line(a, b, col, alpha = 0.55) { c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1; }
  function zone(x, y, r, col) { c.setLineDash([7, 6]); c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.setLineDash([]); }
  function preview(s, d, k, aim, col) {
    line(s, d, col); moveMark(d.x, d.y, col);
    if (k < 0) return;
    const g = R.GEAR[s.gear[k]];
    if (g.kind === 'area') zone(d.x, d.y, g.radius, col);
    if (g.kind === 'self') { c.fillStyle = col; c.font = '16px "Noto Sans"'; c.textAlign = 'center'; c.fillText(g.name, d.x, d.y - 26); }
    if (aim) {
      const base = Math.atan2(aim.y - s.y, aim.x - s.x), l = Math.hypot(aim.x - s.x, aim.y - s.y);
      for (const o of g.spread ? [-g.spread, 0, g.spread] : [0]) {
        const c1 = Math.cos(base + o), s1 = Math.sin(base + o), at = d => ({ x: s.x + c1 * d, y: s.y + s1 * d });
        line(s, at(l), col); if (!g.radius) line(at(l), at(1700), col, 0.25); // laser e torpedos seguem até sair do mapa
      }
      aimMark(aim.x, aim.y, col); if (g.radius) zone(aim.x, aim.y, g.radius, col);
    }
  }
  function buttons() { // botões de equipamento em volta da nave selecionada
    if (step !== 'gear') return [];
    // perto da borda, os botões mudam de lado para não saírem do mapa nem cobrirem a nave
    const s = sel, [a, b] = s.x < 108 ? [76, 146] : s.x > R.W - 108 ? [-146, -76] : [-76, 76];
    return [{ slot: 0, x: s.x + a, y: s.y }, { slot: 1, x: s.x + b, y: s.y }, { slot: -1, x: s.x, y: s.y < 96 ? s.y + 104 : s.y - 76 + Math.max(0, 110 - s.y) }];
  }
  function crashes() {
    const list = mine().map(s => [s, s === sel ? (step === 'move' ? R.clampDest(s, mouse.x, mouse.y) : dest) : orders[s.id] || s]), out = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [a, da] = list[i], [b, db] = list[j];
      if (!R.willCrash(a, da, b, db)) continue;
      let best = null, min = Infinity; // ponto da rota em que ficam mais próximas
      for (let k = 0; k <= 1; k += 0.02) { const p = { x: a.x + (da.x - a.x) * k, y: a.y + (da.y - a.y) * k }, q = { x: b.x + (db.x - b.x) * k, y: b.y + (db.y - b.y) * k }, d = Math.hypot(p.x - q.x, p.y - q.y); if (d < min) { min = d; best = [p, q]; } }
      out.push(best);
    }
    return out;
  }
  function drawPlan() {
    if (round === 1) { // no começo, deixa claro qual frota é de quem
      c.font = '30px "Squada One"'; c.fillStyle = color(side).uiText; c.textAlign = 'left'; c.fillText('Sua frota', 318, 110);
      c.fillStyle = color(1 - side).uiText; c.textAlign = 'right'; c.fillText(names[1 - side], R.W - 318, R.H - 90);
    }
    const col = color(side), ui = col.uiText;
    if (sel && step === 'move') { c.save(); c.globalAlpha = 0.22; c.fillStyle = col.ui; c.beginPath(); c.arc(sel.x, sel.y, R.reach(sel), 0, TAU); c.fill(); c.restore(); }
    if (sel && step === 'aim') {
      const m = R.clampAim(sel, mouse.x, mouse.y); // o círculo acompanha a mira, para qualquer lado
      c.save(); c.globalAlpha = 0.2; c.fillStyle = col.ui; c.beginPath(); c.arc(sel.x, sel.y, Math.max(130, Math.hypot(m.x - sel.x, m.y - sel.y)), 0, TAU); c.fill(); c.restore();
    }
    for (const s of ships) {
      if (!s.alive || s.hidden) continue;
      const o = s === sel ? null : orders[s.id];
      let a = s.a;
      if (o) { a = R.headingFor(s, o); if (Math.hypot(o.x - s.x, o.y - s.y) > 2 || o.slot >= 0) preview(s, o, o.slot, o.tx !== undefined ? { x: o.tx, y: o.ty } : null, ui); }
      if (s === sel) {
        const d = step === 'move' ? R.clampDest(s, mouse.x, mouse.y) : dest;
        a = R.headingFor(s, d);
        preview(s, d, step === 'aim' ? slot : -1, step === 'aim' ? R.clampAim(s, mouse.x, mouse.y) : null, ui);
      }
      drawShip(s, s.x, s.y, a, { alpha: s.cloaked ? 0.45 : 1 });
      if (s.slow) zone(s.x, s.y, 38, '#7fdcff');
      bar(s, s.x, s.y, s.hp, s === sel || near(s, mouse.x, mouse.y, 34));
      if (s === sel) { c.strokeStyle = ui; c.lineWidth = 1.5; c.beginPath(); for (const k of [-1, 1]) { c.moveTo(s.x + k * 38, s.y - 28); c.lineTo(s.x + k * 38, s.y - 38); c.lineTo(s.x + k * 28, s.y - 38); } c.stroke(); }
      else if (s.side === side && !sent && !done(s) && !sel) { c.strokeStyle = ui; c.globalAlpha = 0.5 + 0.4 * Math.sin(performance.now() / 260); c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, 39, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    }
    for (const [p, q] of crashes()) { // aviso de rota de colisão entre as próprias naves
      const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2; c.fillStyle = '#ffd23f'; c.strokeStyle = '#000'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y - 17); c.lineTo(x + 17, y + 13); c.lineTo(x - 17, y + 13); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#000'; c.fillRect(x - 2, y - 7, 4, 11); c.fillRect(x - 2, y + 6, 4, 4);
    }
    for (const b of buttons()) {
      const cd = b.slot >= 0 && sel.cd[b.slot], im = Art.iconImage(b.slot < 0 ? 'none' : sel.gear[b.slot]);
      const on = near(b, mouse.x, mouse.y, 32) && !cd;
      c.fillStyle = on ? '#fff' : cd ? '#5a5a5a' : col.ui; c.fillRect(b.x - 31, b.y - 31, 62, 62); c.fillStyle = '#000'; c.fillRect(b.x - 28, b.y - 28, 56, 56);
      c.globalAlpha = cd ? 0.28 : 1; if (im.complete) c.drawImage(im, b.x - 25, b.y - 25, 50, 50); c.globalAlpha = 1;
    }
  }

  /* ---------- animação da rodada ---------- */
  function drawExec(now) {
    const raw = (now - t0) / 1000, turn = R.clamp(raw / R.TURN_TIME, 0, 1), t = raw - R.TURN_TIME, k = R.clamp(t / R.MOVE_TIME, 0, 1);
    for (const s of tl.ships) {
      if (s.dead !== null && t >= s.dead) { if (hudHp[s.id] !== 0) { hudHp[s.id] = 0; hud(); } continue; }
      const lastHit = tl.hits.filter(h => h.id === s.id && h.t <= t).pop(), hp = lastHit ? lastHit.hp : s.hp0;
      if (s.hidden) { const al = 1 - R.clamp(raw / 0.6, 0, 1); if (al > 0) drawShip(s, s.sx, s.sy, s.a0, { alpha: al }); continue; }
      const x = s.sx + (s.ex - s.sx) * k, y = s.sy + (s.ey - s.sy) * k, a = s.a0 + R.angDiff(s.a, s.a0) * turn;
      if (hudHp[s.id] !== hp) { hudHp[s.id] = hp; hud(); }
      drawShip(s, x, y, a, { engine: k > 0 && k < 1 && (s.ex !== s.sx || s.ey !== s.sy), shield: s.shield && raw > 0.3, alpha: s.cloak ? 0.45 : 1 });
      bar(s, x, y, hp);
    }
    tl.shots.forEach((p, i) => {
      if (t < 0) return;
      once('s' + i, () => { if (p.type !== 'triple' || p !== tl.shots.find(q => q.owner === p.owner)) api.sfx(p.type === 'laser' ? 'laser' : 'launch'); });
      const end = p.speed * p.t1, d = Math.min(p.speed * t, end);
      if (p.type === 'laser') {
        const tail = Math.max(0, p.speed * t - 620); if (tail >= end) return;
        c.lineCap = 'round';
        for (const [w, col] of [[7, 'rgba(40,220,80,.35)'], [2.5, '#c9ffd0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p.sx + p.dx * tail, p.sy + p.dy * tail); c.lineTo(p.sx + p.dx * d, p.sy + p.dy * d); c.stroke(); }
        return;
      }
      if (t >= p.t1) return;
      const x = p.sx + p.dx * d, y = p.sy + p.dy * d, r = p.type === 'triple' ? 6 : 10, hot = p.type === 'grenade';
      const g = c.createRadialGradient(x, y, 0, x, y, r * 1.8); g.addColorStop(0, '#fff'); g.addColorStop(0.35, hot ? '#ffb330' : '#48b4ff'); g.addColorStop(1, 'transparent');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
      line({ x: x - p.dx * r * 4, y: y - p.dy * r * 4 }, { x, y }, hot ? '#ffb330' : '#48b4ff', 0.6);
    });
    tl.booms.forEach((b, i) => {
      const u = t - b.t; if (u < 0) return;
      once('b' + i, () => api.sfx(b.type === 'pulse' ? 'pulse' : b.type === 'crash' ? 'crash' : 'boom'));
      const life = b.type === 'crash' ? 0.6 : 0.9; if (u > life) return;
      const f = u / life, r = b.r * (1 - Math.pow(1 - Math.min(1, f * 1.6), 3)), cold = b.type === 'pulse';
      c.save(); c.globalAlpha = 1 - f;
      const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, r + 1);
      g.addColorStop(0, cold ? 'rgba(200,240,255,.25)' : 'rgba(255,250,210,.95)'); g.addColorStop(0.55, cold ? 'rgba(80,190,255,.3)' : 'rgba(255,160,40,.65)'); g.addColorStop(1, cold ? 'rgba(80,190,255,.55)' : 'rgba(200,40,0,.12)');
      c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
      c.strokeStyle = cold ? '#c8f4ff' : '#ffd98a'; c.lineWidth = 3; c.stroke();
      const q = seeded(i * 97 + 13);
      for (let n = 0; n < 16; n++) {
        const a = q() * TAU, l = r * (0.5 + q() * 0.9);
        if (cold) { c.lineWidth = 2; c.beginPath(); c.moveTo(b.x + Math.cos(a) * r * 0.3, b.y + Math.sin(a) * r * 0.3); c.lineTo(b.x + Math.cos(a + 0.12) * r * 0.65, b.y + Math.sin(a + 0.12) * r * 0.65); c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); c.stroke(); }
        else { c.fillStyle = n % 3 ? '#ffb330' : '#aaa'; c.fillRect(b.x + Math.cos(a) * l, b.y + Math.sin(a) * l, 4, 4); }
      }
      c.restore();
    });
    c.font = '24px "Squada One"'; c.textAlign = 'center';
    for (const h of tl.hits) {
      const u = t - h.t; if (u < 0 || !h.dmg) continue;
      once('h' + h.t + h.id + h.hp, () => api.sfx('hit'));
      if (u > 1.1) continue;
      c.globalAlpha = 1 - u / 1.1; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 4;
      c.strokeText('-' + h.dmg, h.x, h.y - 34 - u * 28); c.fillText('-' + h.dmg, h.x, h.y - 34 - u * 28); c.globalAlpha = 1;
    }
  }
  function once(k, fn) { if (!played.has(k)) { played.add(k); fn(); } }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    drawSky(now);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(scale, 0, 0, scale, 0, 0);
    if (mode === 'plan') drawPlan(); else if (mode === 'exec') drawExec(now);
  }

  /* ---------- interação ---------- */
  const menuOpen = v => $('turnMenu').classList.toggle('on', v);
  const hudHp = {}; // escudo mostrado enquanto a rodada é animada
  let shown = '';
  function hud() {
    const ready = mode === 'plan' && !sent && mine().length && mine().every(done), end = $('hudEnd');
    end.classList.toggle('go', !!ready); end.disabled = $('mEnd').disabled = mode !== 'plan' || sent;
    end.textContent = mode === 'plan' && sent ? 'Aguardando...' : !ready && Date.now() < sure ? 'Finalizar assim mesmo?' : 'Finalizar jogada';
    const key = JSON.stringify([ships.map(s => [s.id, s.cls, hudHp[s.id] ?? s.hp, s.alive, s === sel, done(s)]), races, names, mode, sent]);
    if (key === shown) return; shown = key;
    [side, 1 - side].forEach((i, n) => {
      const box = document.querySelector('#hud .' + (n ? 'foe' : 'me')), col = color(i);
      box.style.setProperty('--c', col.bar); box.style.setProperty('--t', col.uiText); box.querySelector('b').textContent = names[i];
      box.querySelector('.ships').replaceChildren(...ships.filter(s => s.side === i).map(s => {
        const hp = hudHp[s.id] ?? s.hp, dead = hp <= 0 || !s.alive, e = document.createElement(n ? 'div' : 'button');
        e.className = 'ship' + (dead ? ' dead' : '') + (s === sel ? ' sel' : '') + (!n && mode === 'plan' && !dead && done(s) ? ' done' : '');
        e.innerHTML = Art.ship(s.cls, races[i]) + `<i><u style="width:${100 * hp / R.SHIPS[s.cls].hp}%"></u></i><span>${dead ? '0' : Math.round(hp)}</span>`;
        e.title = R.SHIPS[s.cls].name + (dead ? ' (destruída)' : '');
        if (!n) { e.setAttribute('aria-label', e.title + ', escudo ' + hp); e.disabled = dead || mode !== 'plan' || sent; e.onclick = () => { menuOpen(false); select(ships.find(q => q.id === s.id)); }; }
        return e;
      }));
    });
  }
  function role() { // no começo, diz de quem é o planeta: defender ou atacar
    const e = $('role'), def = races[side] === scene, p = R.RACES[scene]; if (!p || document.body.classList.contains('training')) return;
    e.style.setProperty('--r', Art.PAL[scene].uiText); e.firstChild.textContent = def ? 'Defenda ' + p.name : 'Ataque ' + p.name; e.lastChild.textContent = def ? 'A batalha é no seu planeta' : 'A batalha é no planeta de ' + names[1 - side];
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
  }
  function guide() {
    hud();
    if (sent) return hint('Ordens enviadas. Aguardando o adversário...');
    const left = mine().filter(s => !done(s)).length, tip = sel && R.SHIPS[sel.cls].name;
    if (!sel && !left && crashes().length) return hint('Atenção: suas naves vão colidir nessa rota. Clique em uma delas para mudar.');
    if (!sel) return hint(left ? 'Clique em uma das suas naves para dar ordens.' : 'Ordens dadas. Clique em Finalizar jogada ou refaça uma ordem.');
    if (crashes().length) return hint('Atenção: suas naves vão colidir nessa rota. Cada uma perde ' + R.CRASH_DAMAGE + ' de escudo.');
    if (step === 'move') return hint(tip + ': clique no destino, ou na própria nave para ficar parada.' + (sel.slow ? ' Motores afetados pelo pulso.' : ''));
    if (step === 'aim') return hint(R.GEAR[sel.gear[slot]].name + (sel.gear[slot] === 'grenade' ? ': clique onde ela deve explodir.' : ': clique para dar a direção do tiro.'));
    const b = buttons().find(q => near(q, mouse.x, mouse.y, 32));
    if (!b) return hint('Escolha o equipamento desta rodada.');
    if (b.slot < 0) return hint('Não usar nada nesta rodada.');
    hint(R.GEAR[sel.gear[b.slot]].name + (sel.cd[b.slot] ? ': recarregando, disponível na próxima rodada.' : ''));
  }
  function commit(o) {
    orders[sel.id] = o; sel = null; step = 'pick'; api.sfx('ok');
    sendOrders(false);
    guide();
  }
  function select(s) { sel = s; step = 'move'; delete orders[s.id]; api.sfx('click'); guide(); }
  function pos(e) { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * R.W, y: (e.clientY - b.top) / b.height * R.H }; }
  function back() {
    if ($('turnMenu').classList.contains('on')) return menuOpen(false);
    if (step === 'aim') step = 'gear'; else if (step === 'gear') step = 'move'; else { sel = null; step = 'pick'; }
    guide();
  }
  canvas.addEventListener('pointermove', e => { mouse = pos(e); if (mode === 'plan') guide(); });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (mode === 'plan' && !sent) back(); });
  canvas.addEventListener('pointerdown', e => {
    mouse = pos(e);
    if (e.button || mode !== 'plan' || sent) return;
    if ($('turnMenu').classList.contains('on')) return menuOpen(false);
    const m = mouse;
    if (step === 'gear') {
      const b = buttons().filter(q => near(q, m.x, m.y, 32 * touch)).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      if (b) {
        if (b.slot >= 0 && sel.cd[b.slot]) return api.sfx('no');
        slot = b.slot;
        if (slot < 0 || R.GEAR[sel.gear[slot]].kind !== 'shot') return commit({ x: dest.x, y: dest.y, slot });
        step = 'aim'; api.sfx('click'); return guide();
      }
    }
    if (step === 'move') { dest = R.clampDest(sel, m.x, m.y); step = 'gear'; api.sfx('click'); return guide(); }
    if (step === 'aim') { const a = R.clampAim(sel, m.x, m.y); return commit({ x: dest.x, y: dest.y, slot, tx: a.x, ty: a.y }); }
    const hits = mine().filter(s => near(s, m.x, m.y, 36 * touch)).sort((a, b) => done(a) - done(b) || Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
    if (hits.length) select(hits[0]);
    else if (step === 'gear') { step = 'move'; guide(); }
    else if (ships.some(s => s.side !== side && s.alive && !s.hidden && near(s, m.x, m.y, 36))) hint('Essa nave é de ' + names[1 - side] + '. As suas são as que têm o círculo piscando.');
  });
  document.addEventListener('keydown', e => {
    if (mode !== 'plan' || sent || e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape') back();
    else if (e.key.toLowerCase() === 'm') menuOpen(!$('turnMenu').classList.contains('on'));
    else if (['1', '2', '3'].includes(e.key)) { const s = ships.find(q => q.id === side * 3 + (+e.key - 1) && q.alive); if (s) { menuOpen(false); select(s); } }
  });
  $('openMenu').onclick = () => { if (mode !== 'idle') menuOpen(!$('turnMenu').classList.contains('on')); };
  $('mBack').onclick = () => menuOpen(false);
  function finish() { if (mode !== 'plan' || sent) return; sel = null; step = 'pick'; sent = true; menuOpen(false); api.sfx('ok'); sendOrders(true); guide(); }
  $('mEnd').onclick = finish;
  let sure = 0;
  $('hudEnd').onclick = () => { // com nave ainda sem ordem, pede uma confirmação
    if (mine().every(done) || Date.now() < sure) { sure = 0; return finish(); }
    sure = Date.now() + 3500; api.sfx('click'); $('hudEnd').textContent = 'Finalizar assim mesmo?'; setTimeout(hud, 3600);
  };
  $('mChat').onclick = () => { menuOpen(false); api.openComm(); };
  $('mQuit').onclick = () => { const b = $('mQuit'); if (b.dataset.sure) { delete b.dataset.sure; b.firstChild.textContent = 'Render-se'; api.send({ t: 'surrender' }); return menuOpen(false); } b.dataset.sure = '1'; b.firstChild.textContent = 'Confirmar rendição'; setTimeout(() => { delete b.dataset.sure; b.firstChild.textContent = 'Render-se'; }, 3500); };

  function base(m) { side = m.side; races = m.races; setScene(m.scene); round = m.round; $('roundNo').textContent = 'rodada ' + round + ' de ' + R.ROUNDS; $('roundBar').setAttribute('stroke-dasharray', round + ' 10'); $('roundBar').style.stroke = color(side).bar; sure = 0; menuOpen(false); if (!raf) raf = requestAnimationFrame(frame); }
  return {
    init(a) { api = a; }, resize,
    plan(m) {
      // mesma rodada outra vez = a conexão caiu e voltou: mantém o que o jogador já estava fazendo
      const again = mode === 'plan' && round === m.round && side === m.side && !m.final, keep = orders;
      names = m.names; base(m); mode = 'plan';
      ships = side ? m.ships.map(flipShip) : m.ships;
      const got = side ? flipOrders(m.orders || {}) : { ...m.orders };
      orders = {}; for (const s of mine()) { const o = again && keep[s.id] || got[s.id]; if (o) orders[s.id] = o; }
      sent = m.final; for (const k in hudHp) delete hudHp[k];
      if (again) { if (sel) sel = ships.find(s => s.id === sel.id); sendOrders(false); } else { sel = null; step = 'pick'; if (round === 1) role(); }
      guide();
    },
    exec(m) { base(m); mode = 'exec'; names = m.names; tl = side ? flipTimeline(m.tl) : m.tl; played = new Set(); t0 = performance.now() - m.skip; sel = null; for (const s of tl.ships) hudHp[s.id] = s.hp0;
      // quem recarrega a página no meio da animação ainda não tem a lista de naves
      if (!ships.length || ships[0].side === undefined) ships = tl.ships.map(s => ({ id: s.id, side: s.side, cls: s.cls, hp: s.hp0, alive: true }));
      $('toast').classList.remove('on'); hint(''); hud(); },
    foeReady() { if (!sent) api.toast('O adversário já finalizou a jogada.'); },
    stop() { mode = 'idle'; $('role').classList.remove('on'); ships = []; shown = ''; cancelAnimationFrame(raf); raf = 0; menuOpen(false); },
    get planning() { return mode === 'plan'; },
    preload: k => setTimeout(() => setScene(k), 300),
    debug: () => ({ ships, orders, step, side, sel: sel ? sel.id : null, slot, scene, quality })
  };
})();
