/* Piloto automático. Só usa a mesma visão que um jogador humano teria (não trapaceia). */
const R = require('./public/rules.js');
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

exports.race = side => pick(R.RACES_BY_SIDE[side]);

exports.fleet = () => {
  const attack = ['laser', 'torpedo', 'torpedo', 'triple', 'grenade'];
  const support = ['shield', 'cloak', 'pulse', 'boom', 'laser', 'triple'];
  return [0, 1, 2].map(() => ({ cls: pick(Object.keys(R.SHIPS)), gear: [pick(attack), pick(support)] }));
};

exports.orders = (view, side) => {
  const foes = view.filter(s => s.side !== side && s.alive && !s.hidden);
  const out = {}, routes = [];
  const crash = (s, p) => routes.some(q => R.willCrash(s, p, q.s, q.p)) || foes.some(f => Math.hypot(f.x - p.x, f.y - p.y) < 70);
  const near = (s, foe, d) => { const a = Math.atan2(foe.y - s.y, foe.x - s.x), l = Math.max(0, Math.hypot(foe.x - s.x, foe.y - s.y) - d); return { x: s.x + Math.cos(a) * l, y: s.y + Math.sin(a) * l }; };
  for (const s of view.filter(v => v.side === side && v.alive)) {
    const reach = R.reach(s), max = R.SHIPS[s.cls].hp;
    const foe = foes.slice().sort((a, b) => (Math.hypot(a.x - s.x, a.y - s.y) + a.hp * 0.25) - (Math.hypot(b.x - s.x, b.y - s.y) + b.hp * 0.25))[0];
    const aim = foe || { x: rnd(300, R.W - 300), y: rnd(250, R.H - 250), a: 0 };
    const dist = Math.hypot(aim.x - s.x, aim.y - s.y);
    const slotOf = g => s.gear.findIndex((k, i) => k === g && !s.cd[i]);

    if (foe && slotOf('boom') >= 0 && dist < reach + 90 && (s.hp <= max * 0.4 || Math.random() < 0.15)) {
      out[s.id] = { ...near(s, foe, 85), slot: slotOf('boom') }; continue; // para antes de bater, senão a carga pode não detonar
    }
    if (foe && slotOf('pulse') >= 0 && dist < reach + 60 && Math.random() < 0.6) {
      out[s.id] = { ...near(s, foe, 100), slot: slotOf('pulse') }; continue;
    }
    // sorteia destinos e fica com o que deixa o alvo a uma boa distância, sem bater em ninguém
    let best = null, score = -Infinity;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, d = rnd(0.25, 1) * reach;
      const p = R.clampDest(s, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d);
      const v = (crash(s, p) ? -500 : 0) - Math.abs(Math.hypot(aim.x - p.x, aim.y - p.y) - 330) + rnd(0, 160);
      if (v > score) { score = v; best = p; }
    }
    routes.push({ s, p: best });
    const o = { x: best.x, y: best.y, slot: -1 };
    const guard = slotOf('shield') >= 0 ? slotOf('shield') : slotOf('cloak');
    const shots = [0, 1].filter(i => !s.cd[i] && R.GEAR[s.gear[i]].kind === 'shot');
    if (guard >= 0 && (Math.random() < (s.hp < max * 0.5 ? 0.45 : 0.12) || !shots.length)) o.slot = guard;
    else if (shots.length) {
      o.slot = pick(shots);
      const g = R.GEAR[s.gear[o.slot]];
      // chuta para onde o inimigo vai andar enquanto o projétil viaja
      const lead = foe ? Math.min(1, dist / g.speed / R.MOVE_TIME) * R.reach(foe) * rnd(0, 0.8) : 0;
      const dir = foe ? foe.a + rnd(-0.8, 0.8) : 0;
      o.tx = aim.x + Math.cos(dir) * lead + rnd(-22, 22);
      o.ty = aim.y + Math.sin(dir) * lead + rnd(-22, 22);
    }
    out[s.id] = o;
  }
  return out;
};
