/* Treino guiado: uma rodada contra o robô, sem servidor e sem limite de tempo.
   O guia só mostra o próximo passo: nenhum clique é bloqueado, e qualquer arma, alvo ou ordem vale. */
const Training = (() => {
  const R = Rules, $ = id => document.getElementById(id), TARGET = 5; // a fragata inimiga que serve de alvo
  const RACES = ['thalur', 'kharg'], NAMES = ['Você', '[BOT] Fácil'];
  const FLEET = [{ cls: 'fighter', gear: ['laser', 'shield'] }, { cls: 'frigate', gear: ['torpedo', 'pulse'] }, { cls: 'destroyer', gear: ['triple', 'grenade'] }];
  const FOES = [{ cls: 'destroyer', gear: ['torpedo', 'laser'] }, { cls: 'interceptor', gear: ['triple', 'laser'] }, { cls: 'frigate', gear: ['laser', 'laser'] }];
  let on = false, ships = null, orders = {}, sent = false, raf = 0, timer = 0, finish = null, scene = 'thalur', shown = '';
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Deduz o passo olhando o próprio jogo, para qualquer nave, em qualquer ordem.
  const GOAL = { 0: { x: 400, y: 250 }, 1: { x: 560, y: 130 }, 2: { x: 300, y: 440 } };
  const AIM = {
    laser: 'Clique em qualquer lugar para dar a direção. O laser cruza o mapa inteiro: não precisa levar a mira até o inimigo.',
    torpedo: 'Clique em qualquer lugar para dar a direção. O torpedo segue em linha reta, mas demora a chegar.',
    triple: 'Clique em qualquer lugar para dar a direção. Os três torpedos saem em leque.',
    grenade: 'A granada explode no ponto em que você clicar. O círculo tracejado mostra a área atingida.'
  };
  function stage() {
    if (sent) return { n: 6, title: 'Veja o combate', text: 'Todas as naves agem ao mesmo tempo, as suas e as do robô.' };
    const d = Battle.debug(), mine = d.ships.filter(s => s.side === 0), sel = mine.find(s => s.id === d.sel), left = mine.filter(s => !d.orders[s.id] && s !== sel), k = 3 - left.length - (sel ? 1 : 0);
    const count = 'nave ' + Math.min(3, k + 1) + ' de 3';
    if (!sel) {
      if (!left.length) return { n: 5, box: $('hudEnd'), dim: .55, title: 'Finalize a jogada', text: 'Todas as naves têm ordem. Clique no botão para começar o combate.' };
      const s = left[0], name = R.SHIPS[s.cls].name;
      return { n: 1, count, at: s, r: 46, keep: [60, 50, 310, 300], dim: k ? .4 : .62, title: k ? 'Agora a próxima nave' : 'Clique na sua nave', text: k ? 'Ordem dada! Clique na nave destacada: ' + name + '.' : 'Esta é a sua frota. Comece pela nave destacada: ' + name + '.' };
    }
    if (d.step === 'move') return { n: 2, count, at: GOAL[sel.id], r: 46, dim: .3, title: 'Escolha para onde ir', text: 'O círculo azul é o alcance da nave. Clique no ponto marcado ou em outro lugar.' };
    if (d.step === 'gear') {
      const [a, b] = sel.gear.map(g => R.GEAR[g].name);
      return { n: 3, count, area: [Math.max(0, sel.x - 114), Math.max(0, sel.y - 114), sel.x + 114, sel.y + 38], dim: .5, title: 'Escolha uma arma', text: 'Esquerda: ' + a + '. Direita: ' + b + '. O sinal de proibido é para não usar nada.' };
    }
    const g = sel.gear[d.slot]; return { n: 4, count, title: 'Aponte o tiro: ' + R.GEAR[g].name, text: AIM[g] };
  }

  function layout(s) {
    const g = $('guide'), hole = g.querySelector('.hole'), box = g.querySelector('.say'), W = innerWidth, H = innerHeight;
    const key = s.n + s.title + s.text + s.count;
    if (key !== shown) {
      shown = key; box.querySelector('b').textContent = s.title; box.querySelector('p').textContent = s.text;
      box.querySelector('.count').textContent = 'Passo ' + s.n + ' de 6' + (s.count ? ' | ' + s.count : ''); [...box.querySelectorAll('i')].forEach((i, k) => i.classList.toggle('on', k < s.n));
    }
    let q = null;
    if (s.box) { const b = s.box.getBoundingClientRect(); q = { x: b.left - 6, y: b.top - 6, w: b.width + 12, h: b.height + 12 }; }
    else if (s.at) { const m = $('space').getBoundingClientRect(), k = m.width / R.W, r = s.r * k; q = { x: m.left + s.at.x * k - r, y: m.top + s.at.y * k - r, w: r * 2, h: r * 2 }; }
    else if (s.area) { const m = $('space').getBoundingClientRect(), k = m.width / R.W, [a, b, c, d] = s.area; q = { x: m.left + a * k, y: m.top + b * k, w: (c - a) * k, h: (d - b) * k }; }
    hole.style.display = q ? '' : 'none';
    const bw = box.offsetWidth, bh = box.offsetHeight, G = 26;
    let x = (W - bw) / 2, y = H - bh - (s.n === 6 ? 10 : 58); // sem destaque, fica embaixo, fora da ação
    if (q) {
      Object.assign(hole.style, { left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px', borderRadius: s.box || s.area ? '0' : '50%', boxShadow: `0 0 0 4000px rgba(0,0,0,${s.dim})` });
      if (s.keep) { // área que o balão não pode cobrir (ícones, resto da frota)
        const m = $('space').getBoundingClientRect(), k = m.width / R.W, [a, b, c, d] = s.keep, l = Math.min(q.x, m.left + a * k), t = Math.min(q.y, m.top + b * k);
        q = { x: l, y: t, w: Math.max(q.x + q.w, m.left + c * k) - l, h: Math.max(q.y + q.h, m.top + d * k) - t };
      }
      const fit = v => Math.max(8, Math.min(H - bh - 8, v)), fix = v => Math.max(8, Math.min(W - bw - 8, v)), cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      if (q.x + q.w + G + bw < W) { x = q.x + q.w + G; y = fit(cy - 30); }
      else if (q.x - G - bw > 0) { x = q.x - G - bw; y = fit(cy - bh / 2); }
      else if (q.y + q.h + G + bh < H) { x = fix(cx - 60); y = q.y + q.h + G; }
      else { x = fix(cx - 60); y = Math.max(8, q.y - G - bh); }
    }
    box.style.left = x + 'px'; box.style.top = y + 'px'; box.classList.toggle('free', !q);
  }
  function loop() { if (!on) return; raf = requestAnimationFrame(loop); layout(stage()); $('battleClock').textContent = 'treino'; $('roundNo').textContent = sent ? 'combate' : 'sem tempo'; }

  // O menu da batalha (tecla M) não existe no treino.
  const keys = e => { if (e.key.toLowerCase() === 'm') { e.stopPropagation(); e.preventDefault(); } };

  function fight() {
    const all = { ...orders }, foe = ships.find(s => s.id === TARGET);
    const me = ships[0], o = all[0]; // laser apontado quase na direção do alvo: ajuda a acertar o primeiro tiro
    if (o && o.slot === 0 && Math.abs(R.angDiff(Math.atan2(o.ty - me.y, o.tx - me.x), Math.atan2(foe.y - me.y, foe.x - me.x))) < .14) all[0] = { ...o, tx: foe.x, ty: foe.y };
    all[3] = { x: 1040 + rnd(-30, 30), y: 700, slot: 0, tx: rnd(250, 600), ty: rnd(250, 500) };
    all[4] = { x: 740 + rnd(-40, 40), y: 720 + rnd(-40, 40), slot: 0, tx: rnd(250, 500), ty: rnd(200, 450) };
    all[5] = { x: foe.x, y: foe.y - 40, slot: -1 };
    const tl = R.simulate(ships, all), mine = tl.ships.filter(s => s.side === 0);
    Battle.exec({ side: 0, names: NAMES, races: RACES, round: 1, scene, tl: R.viewTimeline(tl, 0), skip: 0 });
    timer = setTimeout(() => {
      const done = { moved: mine.filter(s => Math.hypot(s.ex - s.sx, s.ey - s.sy) > 5).length, dmg: tl.hits.filter(h => h.id > 2).reduce((a, h) => a + h.dmg, 0), shots: tl.shots.some(p => p.side === 0) };
      stop(); finish(done);
    }, (R.TURN_TIME + tl.dur) * 1000);
  }
  function stop() {
    if (!on) return; on = false; cancelAnimationFrame(raf); clearTimeout(timer); $('guide').classList.remove('on'); document.body.classList.remove('training');
    removeEventListener('keydown', keys, true);
  }
  return {
    get on() { return on; }, stop,
    start(end) {
      stop(); on = true; sent = false; orders = {}; shown = ''; finish = end; scene = RACES[Math.random() < .5 ? 0 : 1];
      ships = [...R.makeFleet(0, FLEET), ...R.makeFleet(1, FOES)];
      document.body.classList.add('training'); $('guide').classList.add('on');
      addEventListener('keydown', keys, true);
      Battle.plan({ side: 0, names: NAMES, races: RACES, round: 1, scene, ships: R.viewShips(ships, 0), orders: {}, final: false }); loop();
    },
    send(m) { if (m.t !== 'orders' || sent) return; orders = m.orders; if (m.final) { sent = true; setTimeout(() => on && fight(), 400); } }
  };
})();
