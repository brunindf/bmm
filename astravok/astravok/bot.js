/* Os três robôs. Todos usam as mesmas regras, naves e danos de um jogador humano e só enxergam
   o que um humano veria: não sabem suas ordens, seus equipamentos nem onde está uma nave camuflada.
     1 Fácil    mira torta, esquece de atirar e quase não usa equipamento especial
     2 Médio    mira razoável, tenta prever o movimento e desvia de colisões
     3 Difícil  imagina várias jogadas suas, simula as próprias opções e fica com a melhor */
const R = require('./public/rules.js');
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

exports.LEVELS = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' };
exports.race = side => pick(R.RACES_BY_SIDE[side]);

const STRONG = [
  ['destroyer', 'torpedo', 'laser'], ['destroyer', 'laser', 'shield'], ['destroyer', 'torpedo', 'grenade'],
  ['cruiser', 'torpedo', 'laser'], ['cruiser', 'laser', 'grenade'], ['frigate', 'torpedo', 'pulse']
];
exports.fleet = (level = 2) => {
  if (level === 3) {
    const pool = STRONG.slice();
    return [0, 1, 2].map(() => { const [cls, a, b] = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; return { cls, gear: [a, b] }; });
  }
  const attack = level === 1 ? ['laser', 'torpedo', 'triple'] : ['laser', 'torpedo', 'torpedo', 'triple', 'grenade'];
  const support = ['shield', 'cloak', 'pulse', 'boom', 'laser', 'triple'];
  return [0, 1, 2].map(() => ({ cls: pick(Object.keys(R.SHIPS)), gear: [pick(attack), pick(support)] }));
};

function plan(view, side, level) {
  const easy = level === 1;
  const foes = view.filter(s => s.side !== side && s.alive && !s.hidden);
  const out = {}, routes = [];
  const crash = (s, p) => routes.some(q => R.willCrash(s, p, q.s, q.p)) || foes.some(f => Math.hypot(f.x - p.x, f.y - p.y) < 70);
  const near = (s, foe, d) => { const a = Math.atan2(foe.y - s.y, foe.x - s.x), l = Math.max(0, Math.hypot(foe.x - s.x, foe.y - s.y) - d); return { x: s.x + Math.cos(a) * l, y: s.y + Math.sin(a) * l }; };
  for (const s of view.filter(v => v.side === side && v.alive)) {
    const reach = R.reach(s), max = R.SHIPS[s.cls].hp;
    const weight = f => Math.hypot(f.x - s.x, f.y - s.y) + f.hp * 0.25;
    const foe = easy ? (foes.length ? pick(foes) : null) : foes.slice().sort((a, b) => weight(a) - weight(b))[0];
    const aim = foe || { x: rnd(300, R.W - 300), y: rnd(250, R.H - 250), a: 0 };
    const dist = Math.hypot(aim.x - s.x, aim.y - s.y);
    const slotOf = g => s.gear.findIndex((k, i) => k === g && !s.cd[i]);

    if (foe && slotOf('boom') >= 0 && dist < reach + 90 && (s.hp <= max * 0.4 || Math.random() < 0.15) && !(easy && Math.random() < 0.7)) {
      out[s.id] = { ...near(s, foe, 85), slot: slotOf('boom') }; continue; // para antes de bater, senão a carga pode não detonar
    }
    if (foe && slotOf('pulse') >= 0 && dist < reach + 60 && Math.random() < (easy ? 0.15 : 0.6)) {
      out[s.id] = { ...near(s, foe, 100), slot: slotOf('pulse') }; continue;
    }
    // sorteia destinos e fica com o que deixa o alvo a uma boa distância, sem bater em ninguém
    let best = null, score = -Infinity;
    for (let i = 0; i < (easy ? 3 : 40); i++) {
      const a = Math.random() * Math.PI * 2, d = rnd(0.25, 1) * reach;
      const p = R.clampDest(s, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d);
      const v = (crash(s, p) ? -500 : 0) - Math.abs(Math.hypot(aim.x - p.x, aim.y - p.y) - 330) + rnd(0, 160);
      if (v > score) { score = v; best = p; }
    }
    routes.push({ s, p: best });
    const o = { x: best.x, y: best.y, slot: -1 };
    const guard = slotOf('shield') >= 0 ? slotOf('shield') : slotOf('cloak');
    const shots = [0, 1].filter(i => !s.cd[i] && R.GEAR[s.gear[i]].kind === 'shot');
    if (guard >= 0 && (Math.random() < (easy ? 0.08 : s.hp < max * 0.5 ? 0.45 : 0.12) || !shots.length)) o.slot = guard;
    else if (shots.length && !(easy && Math.random() < 0.3)) {
      o.slot = pick(shots);
      const g = R.GEAR[s.gear[o.slot]];
      // chuta para onde o inimigo vai andar enquanto o projétil viaja (o Fácil não pensa nisso)
      const lead = foe && !easy ? Math.min(1, dist / g.speed / R.MOVE_TIME) * R.reach(foe) * rnd(0, 0.8) : 0;
      const dir = foe ? foe.a + rnd(-0.8, 0.8) : 0, err = easy ? 95 : 22;
      o.tx = aim.x + Math.cos(dir) * lead + rnd(-err, err);
      o.ty = aim.y + Math.sin(dir) * lead + rnd(-err, err);
    }
    out[s.id] = o;
  }
  return out;
}
exports.orders = plan;

/* ---------- Difícil ---------- */
const SCENES = 10, TRIES = 130;
function* search(view, side) {
  const known = view.filter(s => s.side === side || !s.hidden);
  // não conhece os equipamentos do adversário, então supõe armas comuns
  const guess = () => known.map(s => s.side === side ? s : { ...s, gear: [pick(['torpedo', 'laser', 'triple']), pick(['laser', 'torpedo', 'grenade', 'shield'])], cd: [0, 0] });
  const scenes = [];
  for (let i = 0; i < SCENES; i++) { const ships = guess(); scenes.push({ ships, foe: plan(R.viewShips(ships, 1 - side), 1 - side, 2) }); }
  const value = orders => {
    let v = 0;
    for (const { ships, foe } of scenes) {
      const now = ships.map(s => ({ ...s, cd: s.cd.slice() }));
      R.simulate(now, { ...foe, ...orders });
      for (const s of now) v += (s.side === side ? 1 : -1.05) * (s.hp + (s.alive ? 260 : 0));
    }
    return v;
  };
  let best = plan(view, side, 2), top = value(best);
  yield best;
  const ids = view.filter(s => s.side === side && s.alive).map(s => s.id);
  for (let i = 0; i < TRIES; i++) {
    const fresh = plan(view, side, 2), id = pick(ids);
    // no começo compara jogadas inteiras; depois refina a melhor, uma nave por vez
    const next = i < 25 ? fresh : { ...best, [id]: i % 3 === 0 && best[id].tx !== undefined
      ? { ...best[id], tx: best[id].tx + rnd(-70, 70), ty: best[id].ty + rnd(-70, 70) } : fresh[id] };
    const v = value(next);
    if (v > top) { top = v; best = next; }
    yield best;
  }
}
exports.thinkNow = (view, side, level) => { if (level < 3) return plan(view, side, level); let b; for (b of search(view, side)); return b; };
// Pensa em fatias curtas para não travar as outras partidas do servidor; no máximo "limit" ms.
exports.think = (view, side, level, limit, done) => {
  if (level < 3) return done(plan(view, side, level));
  const it = search(view, side), end = Date.now() + limit; let best = null;
  (function slice() {
    const stop = Date.now() + 12;
    do { const s = it.next(); if (s.done) return done(best); best = s.value; } while (Date.now() < stop);
    if (Date.now() > end) return done(best);
    setTimeout(slice, 6);
  })();
};
