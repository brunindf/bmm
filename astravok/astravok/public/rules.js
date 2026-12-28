/* Regras do jogo. Este arquivo é usado pelo servidor (Node) e pelo navegador.
   Quer rebalancear? Quase tudo se ajusta nas tabelas SHIPS e GEAR logo abaixo. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Rules = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const W = 1280, H = 960, MARGIN = 60;
  const ROUNDS = 10;          // rodadas até o fim da partida
  const PLAN_SECONDS = 80;    // 1 min e 20 s para dar as ordens
  const RACE_SECONDS = 60;    // escolha do planeta
  const FLEET_SECONDS = 150;  // montagem das 3 naves
  const MOVE_SCALE = 0.5;     // alcance = velocidade x MOVE_SCALE
  const MOVE_TIME = 3;        // segundos que o movimento leva na animação
  const TURN_TIME = 0.6;      // giro da nave antes de a rodada começar
  const CRASH_DAMAGE = 150;   // dano para cada nave em uma colisão

  const SHIPS = {
    interceptor: { name: 'Interceptador', speed: 1200, hp: 400, weight: 4500, crew: 1, r: 20, size: 58 },
    fighter:     { name: 'Caça Estelar', speed: 1000, hp: 600, weight: 9200, crew: 2, r: 22, size: 62 },
    frigate:     { name: 'Fragata', speed: 800, hp: 800, weight: 23100, crew: 9, r: 24, size: 66 },
    cruiser:     { name: 'Cruzador', speed: 600, hp: 1000, weight: 56700, crew: 23, r: 27, size: 70 },
    destroyer:   { name: 'Destróier', speed: 400, hp: 1200, weight: 120300, crew: 54, r: 30, size: 76 }
  };

  // kind: shot = projétil com alvo | self = age na própria nave | area = explode no destino
  const GEAR = {
    laser:   { name: 'Laser', kind: 'shot', dmg: 100, speed: 2600 },
    torpedo: { name: 'Torpedo', kind: 'shot', dmg: 300, speed: 380 },
    triple:  { name: 'Torpedo Triplo', kind: 'shot', dmg: 100, speed: 380, spread: 0.2 },
    pulse:   { name: 'Pulso Iônico', kind: 'area', dmg: 150, radius: 170, recharge: 1 },
    shield:  { name: 'Gerador de Escudo', kind: 'self', recharge: 1 },
    cloak:   { name: 'Camuflagem', kind: 'self', recharge: 1 },
    boom:    { name: 'Autodestruição', kind: 'area', dmg: 800, radius: 170 },
    grenade: { name: 'Granada de Fusão', kind: 'shot', dmg: 200, speed: 420, radius: 130 }
  };

  const RACES = {
    thalur: { name: 'Thalur', side: 0 },
    sylvar: { name: 'Sylvar', side: 0 },
    kharg:  { name: 'Kharg', side: 1 },
    ignath: { name: 'Ignath', side: 1 }
  };
  const RACES_BY_SIDE = [['thalur', 'sylvar'], ['ignath', 'kharg']];

  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  function makeFleet(side, fleet) {
    const spots = [[110, 100], [260, 100], [110, 250]];
    return fleet.map((f, i) => ({
      id: side * 3 + i, side, cls: f.cls, gear: f.gear.slice(), cd: [0, 0],
      hp: SHIPS[f.cls].hp, alive: true, slow: false, cloaked: false,
      x: side ? W - spots[i][0] : spots[i][0],
      y: side ? H - spots[i][1] : spots[i][1],
      a: side ? -Math.PI * 3 / 4 : Math.PI / 4
    }));
  }

  const reach = s => SHIPS[s.cls].speed * MOVE_SCALE * (s.slow ? 0.5 : 1);

  function clampDest(s, x, y) {
    let dx = x - s.x, dy = y - s.y;
    const d = Math.hypot(dx, dy), R = reach(s);
    if (d < 18) return { x: s.x, y: s.y };
    if (d > R) { dx *= R / d; dy *= R / d; }
    return { x: clamp(s.x + dx, MARGIN, W - MARGIN), y: clamp(s.y + dy, MARGIN, H - MARGIN) };
  }

  const headingFor = (s, d) => Math.hypot(d.x - s.x, d.y - s.y) < 2 ? s.a : Math.atan2(d.y - s.y, d.x - s.x);

  // A nave atira para qualquer lado; o alvo só precisa ficar dentro do mapa.
  function clampAim(s, x, y) {
    let dist = Math.max(50, Math.hypot(x - s.x, y - s.y));
    const a = Math.atan2(y - s.y, x - s.x);
    const c = Math.cos(a), n = Math.sin(a);
    if (c > 1e-6) dist = Math.min(dist, (W - 4 - s.x) / c);
    if (c < -1e-6) dist = Math.min(dist, (4 - s.x) / c);
    if (n > 1e-6) dist = Math.min(dist, (H - 4 - s.y) / n);
    if (n < -1e-6) dist = Math.min(dist, (4 - s.y) / n);
    return { x: s.x + c * dist, y: s.y + n * dist };
  }

  function cleanOrder(s, o) {
    const num = v => typeof v === 'number' && Number.isFinite(v);
    if (!o || !num(o.x) || !num(o.y)) return { x: s.x, y: s.y, slot: -1 };
    const d = clampDest(s, o.x, o.y);
    const r = { x: d.x, y: d.y, slot: -1 };
    if ((o.slot === 0 || o.slot === 1) && !s.cd[o.slot]) {
      const g = GEAR[s.gear[o.slot]];
      if (g.kind !== 'shot') r.slot = o.slot;
      else if (num(o.tx) && num(o.ty)) {
        const t = clampAim(s, o.tx, o.ty);
        r.slot = o.slot; r.tx = t.x; r.ty = t.y;
      }
    }
    return r;
  }

  function segDist(px, py, qx, qy) { // distância da origem ao segmento P-Q
    const dx = qx - px, dy = qy - py, l = dx * dx + dy * dy;
    const u = l ? clamp(-(px * dx + py * dy) / l, 0, 1) : 0;
    return Math.hypot(px + dx * u, py + dy * u);
  }

  // Duas naves que partem juntas, cada uma para o seu destino, vão se tocar?
  function willCrash(a, da, b, db) {
    const min = SHIPS[a.cls].r + SHIPS[b.cls].r;
    if (Math.hypot(a.x - b.x, a.y - b.y) < min) return false; // já estavam encostadas
    return segDist(a.x - b.x, a.y - b.y, da.x - db.x, da.y - db.y) < min;
  }

  /* Resolve uma rodada: as seis naves agem ao mesmo tempo.
     Altera "ships" e devolve a linha do tempo que os navegadores animam. */
  function simulate(ships, orders) {
    const tl = { ships: [], shots: [], hits: [], booms: [], dur: 0 };
    const act = [];
    for (const s of ships) {
      if (!s.alive) continue;
      const o = cleanOrder(s, orders[s.id]);
      const h = headingFor(s, o);
      const g = o.slot >= 0 ? s.gear[o.slot] : null;
      const track = { id: s.id, side: s.side, cls: s.cls, sx: s.x, sy: s.y, ex: o.x, ey: o.y, a0: s.a, a: h, hp0: s.hp, dead: null, shield: g === 'shield', cloak: g === 'cloak' };
      tl.ships.push(track);
      act.push({ s, o, g, track, h, px: s.x, py: s.y, x: s.x, y: s.y, slowed: false });
      if (g && GEAR[g].kind === 'shot') {
        const base = Math.atan2(o.ty - s.y, o.tx - s.x), G = GEAR[g], m = SHIPS[s.cls].r;
        for (const off of G.spread ? [-G.spread, 0, G.spread] : [0]) {
          const c = Math.cos(base + off), n = Math.sin(base + off);
          tl.shots.push({ type: g, owner: s.id, side: s.side, sx: s.x + c * m, sy: s.y + n * m, dx: c, dy: n, speed: G.speed, t1: null,
            max: g === 'grenade' ? Math.max(1, Math.hypot(o.tx - s.x, o.ty - s.y) - m) : Infinity });
        }
      }
    }
    const hurt = (v, dmg, t) => {
      if (!v.s.alive) return;
      const real = v.track.shield ? dmg / 2 : dmg;
      v.s.hp = Math.max(0, v.s.hp - real);
      tl.hits.push({ t, id: v.s.id, dmg: real, hp: v.s.hp, x: v.x, y: v.y });
      if (v.s.hp <= 0) {
        v.s.alive = false; v.track.dead = t;
        tl.booms.push({ t, type: 'death', x: v.x, y: v.y, r: SHIPS[v.s.cls].size });
      }
    };
    const blast = (type, x, y, t, skip) => {
      const G = GEAR[type];
      tl.booms.push({ t, type, x, y, r: G.radius });
      for (const v of act) {
        if (!v.s.alive || (skip && skip(v))) continue;
        if (Math.hypot(v.x - x, v.y - y) <= G.radius + SHIPS[v.s.cls].r * 0.5) {
          hurt(v, G.dmg, t);
          if (type === 'pulse') v.slowed = true;
        }
      }
    };

    // Colisões: cada par se machuca no máximo uma vez por rodada, aliados inclusive.
    // Quem já começa a rodada encostado não toma dano de novo.
    const gap = (v, w) => SHIPS[v.s.cls].r + SHIPS[w.s.cls].r;
    const pairs = [];
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++)
      if (Math.hypot(act[i].x - act[j].x, act[i].y - act[j].y) >= gap(act[i], act[j])) pairs.push([act[i], act[j], false]);

    const dt = 1 / 60;
    let t = 0, last = MOVE_TIME, arrived = false;
    while (t < 8) {
      const t0 = t; t += dt;
      const k = Math.min(1, t / MOVE_TIME);
      for (const v of act) {
        v.px = v.x; v.py = v.y;
        if (!v.s.alive) continue;
        v.x = v.track.sx + (v.track.ex - v.track.sx) * k;
        v.y = v.track.sy + (v.track.ey - v.track.sy) * k;
      }
      if (!arrived) for (const q of pairs) {
        const [v, w] = q;
        if (q[2] || !v.s.alive || !w.s.alive) continue;
        if (segDist(v.px - w.px, v.py - w.py, v.x - w.x, v.y - w.y) < gap(v, w)) {
          q[2] = true;
          tl.booms.push({ t, type: 'crash', x: (v.x + w.x) / 2, y: (v.y + w.y) / 2, r: 46 });
          hurt(v, CRASH_DAMAGE, t); hurt(w, CRASH_DAMAGE, t);
        }
      }
      let flying = 0;
      for (const p of tl.shots) {
        if (p.t1 !== null) continue;
        const d0 = p.speed * t0, d1 = Math.min(p.speed * t, p.max);
        const ax = p.sx + p.dx * d0, ay = p.sy + p.dy * d0, bx = p.sx + p.dx * d1, by = p.sy + p.dy * d1;
        let hit = null, best = Infinity;
        for (const v of act) {
          if (!v.s.alive || v.s.side === p.side) continue; // tiros diretos passam pelos aliados
          if (segDist(ax - v.px, ay - v.py, bx - v.x, by - v.y) <= SHIPS[v.s.cls].r) {
            const d = Math.hypot(v.x - ax, v.y - ay);
            if (d < best) { best = d; hit = v; }
          }
        }
        if (hit) {
          p.t1 = t;
          if (p.type === 'grenade') blast('grenade', bx, by, t);
          else { hurt(hit, GEAR[p.type].dmg, t); }
        } else if (d1 >= p.max) { p.t1 = t; blast('grenade', bx, by, t); }
        else if (bx < -40 || by < -40 || bx > W + 40 || by > H + 40) p.t1 = t;
        else flying++;
        if (p.t1 !== null) last = Math.max(last, t);
      }
      if (!arrived && t >= MOVE_TIME) {
        arrived = true;
        const ready = act.filter(v => v.s.alive); // quem chegou vivo aciona os equipamentos de área
        for (const v of ready) if (v.g === 'pulse') blast('pulse', v.x, v.y, t, w => w.s.side === v.s.side);
        const bombs = ready.filter(v => v.g === 'boom');
        for (const v of bombs) {
          blast('boom', v.x, v.y, t, w => w === v);
          if (v.s.alive) { v.s.hp = 0; v.s.alive = false; v.track.dead = t; tl.hits.push({ t, id: v.s.id, dmg: 0, hp: 0, x: v.x, y: v.y }); }
        }
      }
      if (arrived && !flying) break;
    }
    for (const p of tl.shots) { if (p.t1 === null) p.t1 = t; delete p.max; }
    tl.dur = last + 1.2;
    for (const v of act) {
      const s = v.s;
      s.x = v.x; s.y = v.y; s.a = v.h; s.slow = v.slowed;
      s.cloaked = s.alive && v.g === 'cloak';
      s.cd = s.cd.map((c, i) => i === v.o.slot && GEAR[v.g].recharge ? GEAR[v.g].recharge : Math.max(0, c - 1));
    }
    return tl;
  }

  // O que cada lado pode saber: nave inimiga camuflada não revela posição.
  function viewShips(ships, side) {
    return ships.map(s => {
      if (s.side === side) return { ...s };
      const o = { id: s.id, side: s.side, cls: s.cls, hp: s.hp, alive: s.alive, slow: s.slow };
      return s.cloaked ? { ...o, hidden: true } : { ...o, x: s.x, y: s.y, a: s.a };
    });
  }
  function viewTimeline(tl, side) {
    return { ...tl, ships: tl.ships.map(k => k.side !== side && k.cloak
      ? { id: k.id, side: k.side, cls: k.cls, sx: k.sx, sy: k.sy, a0: k.a0, hp0: k.hp0, dead: k.dead, hidden: true } : k) };
  }

  function outcome(ships, round) {
    const n = [0, 1].map(i => ships.filter(s => s.side === i && s.alive).length);
    const hp = [0, 1].map(i => ships.reduce((a, s) => a + (s.side === i ? s.hp : 0), 0));
    if (n[0] && n[1] && round < ROUNDS) return null;
    if (!n[0] || !n[1]) return { winner: n[0] ? 0 : n[1] ? 1 : -1, reason: 'fleet', n, hp };
    const w = n[0] !== n[1] ? +(n[1] > n[0]) : hp[0] !== hp[1] ? +(hp[1] > hp[0]) : -1;
    return { winner: w, reason: 'rounds', n, hp };
  }

  function validFleet(f) {
    return Array.isArray(f) && f.length === 3 && f.every(s => s && has(SHIPS, s.cls) &&
      Array.isArray(s.gear) && s.gear.length === 2 && s.gear.every(g => has(GEAR, g)));
  }

  return { W, H, MARGIN, ROUNDS, PLAN_SECONDS, RACE_SECONDS, FLEET_SECONDS, MOVE_TIME, TURN_TIME, CRASH_DAMAGE, SHIPS, GEAR, RACES, RACES_BY_SIDE,
    has, clamp, angDiff, makeFleet, reach, clampDest, headingFor, clampAim, willCrash, cleanOrder, simulate, viewShips, viewTimeline, outcome, validFleet };
});
