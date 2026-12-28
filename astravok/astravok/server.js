/* COSMARIUM - servidor. Rode com:  node server.js   (porta opcional: node server.js 3000) */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const attachWs = require('./ws.js');
const R = require('./public/rules.js');
const bot = require('./bot.js');

const PORT = Number(process.argv[2] || process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  const file = path.join(PUBLIC, path.normalize(p === '/' ? '/index.html' : p));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

/* ---------- sala ---------- */
const players = new Map();     // token -> jogador
const challenges = new Set();  // "de>para"
let nextId = 1;
const BOTS = Object.keys(bot.LEVELS).map(l => ({ id: nextId++, name: '[BOT] ' + bot.LEVELS[l], level: Number(l), isBot: true, match: null }));
const online = () => [...players.values()];
const byId = id => BOTS.find(b => b.id === id) || online().find(p => p.id === id);
const send = (p, m) => { if (p && p.ws) p.ws.send(m); };
const log = (p, k, text, extra) => send(p, { t: 'log', k, text, ...extra });
const lobbyOnly = () => online().filter(p => !p.match);

function sendUsers() {
  const list = [...BOTS.map(b => ({ id: b.id, name: b.name, bot: true })), ...online().map(p => ({ id: p.id, name: p.name, busy: !!p.match }))];
  for (const p of online()) send(p, { t: 'users', list });
}
function welcome(p) {
  const n = online().length, b = online().filter(x => x.match).length;
  log(p, 'motd', '', { humans: n, bots: BOTS.length, busy: b });
}
function dropChallenges(p) { for (const c of challenges) if (c.split('>').includes(String(p.id))) challenges.delete(c); }

function removePlayer(p) {
  players.delete(p.token);
  dropChallenges(p);
  for (const o of lobbyOnly()) log(o, 'info', p.name + ' saiu da sala.');
  sendUsers();
}

/* ---------- partida ---------- */
class Match {
  constructor(a, b) {
    this.p = [a, b]; this.race = [null, null]; this.fleet = [null, null]; this.draft = [null, null];
    this.round = 0; this.ships = null; this.orders = [{}, {}]; this.final = [false, false];
    this.scene = null; this.phase = ''; this.timer = null; this.deadline = 0; this.over = false;
    for (const x of this.p) if (!x.isBot) { x.match = this; dropChallenges(x); }
    sendUsers();
    for (const o of lobbyOnly()) log(o, 'info', a.name + ' e ' + b.name + ' entraram em batalha.');
    this.setPhase('race', R.RACE_SECONDS, () => { this.fillRace(); this.startFleet(); });
    this.botDo(i => { this.race[i] = bot.race(i); this.checkRace(); }, 1500);
  }
  sideOf(p) { return this.p.indexOf(p); }
  each(fn) { this.p.forEach((p, i) => { if (!p.isBot) fn(p, i); }); }
  botDo(fn, ms) {
    const i = this.p.findIndex(p => p.isBot), ph = this.phase, r = this.round;
    if (i >= 0) setTimeout(() => { if (!this.over && this.phase === ph && this.round === r) fn(i); }, ms);
  }
  setPhase(phase, seconds, onEnd) {
    clearTimeout(this.timer);
    this.phase = phase; this.deadline = Date.now() + seconds * 1000;
    this.timer = setTimeout(onEnd, seconds * 1000);
    this.each((p, i) => this.sync(p, i));
  }
  sync(p, i) {
    const ms = Math.max(0, this.deadline - Date.now()), o = 1 - i;
    const base = { side: i, names: this.p.map(x => x.name), ms, scene: this.scene };
    if (this.phase === 'race') send(p, { t: 'race', ...base, options: R.RACES_BY_SIDE[i], mine: this.race[i] });
    else if (this.phase === 'fleet') send(p, { t: 'fleet', ...base, race: this.race[i], foeRace: this.race[o], ready: !!this.fleet[i], draft: this.draft[i] });
    else if (this.phase === 'plan') send(p, { t: 'plan', ...base, races: this.race, round: this.round, ships: R.viewShips(this.ships, i), orders: this.orders[i], final: this.final[i] });
    else if (this.phase === 'exec') send(p, { t: 'exec', ...base, races: this.race, round: this.round, tl: R.viewTimeline(this.tl, i), skip: Math.max(0, Date.now() - this.execAt) });
  }
  fillRace() { this.race = this.race.map((r, i) => r || bot.race(i)); }
  checkRace() { if (this.race[0] && this.race[1]) this.startFleet(); }
  startFleet() {
    this.scene = this.race[Math.random() < 0.5 ? 0 : 1]; // cenário sorteado entre os planetas dos dois; os dois veem o mesmo
    this.setPhase('fleet', R.FLEET_SECONDS, () => {
      // tempo esgotado: aproveita o que já foi escolhido e completa o resto por sorteio
      [0, 1].forEach(i => {
        if (this.fleet[i]) return;
        const rnd = bot.fleet(), d = Array.isArray(this.draft[i]) ? this.draft[i] : [];
        this.fleet[i] = rnd.map((f, k) => {
          const s = d[k] || {}, g = Array.isArray(s.gear) ? s.gear : [];
          return { cls: R.has(R.SHIPS, s.cls) ? s.cls : f.cls, gear: f.gear.map((w, j) => R.has(R.GEAR, g[j]) ? g[j] : w) };
        });
      });
      this.startBattle();
    });
    this.botDo(i => { this.fleet[i] = bot.fleet(this.p[i].level); this.checkFleet(); }, 2500);
  }
  checkFleet() { if (this.fleet[0] && this.fleet[1]) this.startBattle(); }
  startBattle() {
    this.ships = [...R.makeFleet(0, this.fleet[0]), ...R.makeFleet(1, this.fleet[1])];
    this.nextRound();
  }
  nextRound() {
    this.round++; this.orders = [{}, {}]; this.final = [false, false];
    this.setPhase('plan', R.PLAN_SECONDS, () => this.execute());
    this.botDo(i => {
      const round = this.round;
      bot.think(R.viewShips(this.ships, i), i, this.p[i].level, 1500, orders => {
        if (this.over || this.phase !== 'plan' || this.round !== round) return;
        this.orders[i] = orders; this.final[i] = true; this.checkFinal();
      });
    }, 1500 + Math.random() * 2500);
  }
  checkFinal() { if (this.final[0] && this.final[1]) this.execute(); else this.each((p, i) => send(p, { t: 'final', mine: this.final[i], foe: this.final[1 - i] })); }
  execute() {
    const all = {};
    for (const s of this.ships) all[s.id] = R.has(this.orders[s.side], String(s.id)) ? this.orders[s.side][s.id] : null;
    this.tl = R.simulate(this.ships, all);
    this.execAt = Date.now();
    this.setPhase('exec', R.TURN_TIME + this.tl.dur, () => {
      const r = R.outcome(this.ships, this.round);
      if (r) this.end(r); else this.nextRound();
    });
  }
  end(r) {
    if (this.over) return;
    this.over = true; this.phase = 'over'; clearTimeout(this.timer);
    this.each((p, i) => {
      p.match = null;
      send(p, { t: 'end', side: i, names: this.p.map(x => x.name), races: this.race, round: this.round, scene: this.scene, ships: (this.ships || []).map(s => ({ side: s.side, cls: s.cls, alive: s.alive })), ...r });
    });
    const names = this.p.map(x => x.name);
    for (const o of lobbyOnly()) if (!this.p.includes(o)) log(o, 'info', r.winner < 0 ? names.join(' e ') + ' empataram.' : names[r.winner] + ' venceu ' + names[1 - r.winner] + '.');
    sendUsers();
  }
  quit(p, reason) {
    const i = this.sideOf(p), n = [0, 1].map(k => this.ships ? this.ships.filter(s => s.side === k && s.alive).length : 3);
    const hp = [0, 1].map(k => this.ships ? this.ships.reduce((a, s) => a + (s.side === k ? s.hp : 0), 0) : 0);
    this.end({ winner: 1 - i, reason, n, hp });
  }
}

/* ---------- mensagens ---------- */
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);

const on = {
  challenge(p, m) {
    const o = byId(m.id);
    if (!o || o === p || p.match) return;
    if (o.match) return log(p, 'info', o.name + ' está em batalha. O desafio não foi enviado; espere a partida terminar.');
    if (challenges.has(o.id + '>' + p.id)) return on.accept(p, { id: o.id });
    if (challenges.has(p.id + '>' + o.id)) return log(p, 'info', 'Seu desafio a ' + o.name + ' ainda está aguardando resposta.');
    log(p, 'ok', 'Você desafiou ' + o.name + ' para uma partida.');
    if (o.isBot) {
      challenges.add(o.id + '>' + p.id);
      log(p, 'link', o.name + ' aceitou seu desafio.', { id: o.id });
    } else {
      challenges.add(p.id + '>' + o.id);
      log(o, 'link', p.name + ' desafiou você para uma partida.', { id: p.id });
    }
  },
  accept(p, m) {
    const o = byId(m.id);
    if (!o || p.match) return;
    if (!challenges.has(o.id + '>' + p.id)) return log(p, 'info', 'Este desafio não vale mais.');
    if (o.match || (!o.isBot && !o.ws)) return log(p, 'info', o.name + ' não está disponível agora.');
    if (o.isBot) { challenges.delete(o.id + '>' + p.id); new Match(p, o); }
    else new Match(o, p); // quem desafiou fica no canto superior esquerdo
  },
  chat(p, m) {
    const text = clean(m.text, 200);
    if (!text) return;
    const now = Date.now();
    p.spam = (p.spam || []).filter(t => now - t < 5000);
    if (p.spam.length >= 6) return log(p, 'info', 'Calma, comandante! Espere alguns segundos.');
    p.spam.push(now);
    if (text[0] === '/') {
      const c = text.slice(1).split(' ')[0].toLowerCase();
      if (c === 'help' || c === 'ajuda') return log(p, 'info', 'Comandos: /help mostra esta ajuda, /quem lista os pilotos, /bot facil, /bot medio e /bot dificil desafiam um robô.');
      if (c === 'quem') return log(p, 'info', 'Na sala: ' + online().map(x => x.name + (x.match ? ' (em batalha)' : '')).join(', '));
      if (c === 'bot') {
        const want = text.slice(4).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const b = BOTS.find(x => x.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').endsWith(want || 'medio'));
        return b ? on.challenge(p, { id: b.id }) : log(p, 'info', 'Robôs disponíveis: facil, medio e dificil.');
      }
      return log(p, 'info', 'Comando desconhecido. Digite /help.');
    }
    const to = p.match ? p.match.p.filter(x => !x.isBot) : lobbyOnly();
    for (const o of to) log(o, 'chat', text, { from: p.name, battle: !!p.match });
  },
  race(p, m) {
    const g = p.match; if (!g || g.phase !== 'race') return;
    const i = g.sideOf(p);
    if (!R.RACES_BY_SIDE[i].includes(m.race)) return;
    g.race[i] = m.race; g.checkRace();
  },
  draft(p, m) {
    const g = p.match; if (!g || g.phase !== 'fleet' || !Array.isArray(m.fleet)) return;
    g.draft[g.sideOf(p)] = m.fleet.slice(0, 3);
  },
  ready(p, m) {
    const g = p.match; if (!g || g.phase !== 'fleet' || !R.validFleet(m.fleet)) return;
    const i = g.sideOf(p); if (g.fleet[i]) return;
    g.fleet[i] = m.fleet.map(s => ({ cls: s.cls, gear: s.gear.slice(0, 2) }));
    g.checkFleet();
  },
  orders(p, m) {
    const g = p.match; if (!g || g.phase !== 'plan' || m.round !== g.round || !m.orders || typeof m.orders !== 'object') return;
    const i = g.sideOf(p); if (g.final[i]) return;
    g.orders[i] = m.orders;
    if (m.final) { g.final[i] = true; g.checkFinal(); }
  },
  surrender(p) { if (p.match) p.match.quit(p, 'surrender'); },
  lobby(p) { if (!p.match) { sendUsers(); welcome(p); } },
  leave(p) { if (p.match) p.match.quit(p, 'left'); const ws = p.ws; p.ws = null; removePlayer(p); if (ws) ws.player = null; }
};

attachWs(server, ws => {
  ws.player = null;
  ws.onmessage = m => {
    let p = ws.player;
    if (!p) {
      if (m.t === 'resume' && players.has(m.token)) {
        p = players.get(m.token);
        clearTimeout(p.gone);
        if (p.ws) { p.ws.player = null; p.ws.send({ t: 'replaced' }); p.ws.close(); }
        ws.player = p; p.ws = ws;
        send(p, { t: 'welcome', token: p.token, id: p.id, name: p.name, back: true, inMatch: !!p.match });
        sendUsers();
        if (p.match) p.match.sync(p, p.match.sideOf(p)); else welcome(p);
        return;
      }
      if (m.t === 'resume') return ws.send({ t: 'expired' });
      if (m.t !== 'join') return;
      const name = clean(m.name, 16);
      if (!name) return ws.send({ t: 'error', text: 'Escreva um apelido para entrar.' });
      if (/^\[bot\]/i.test(name) || online().some(x => x.name.toLowerCase() === name.toLowerCase()))
        return ws.send({ t: 'error', text: 'Este apelido já está em uso. Escolha outro.' });
      p = { id: nextId++, token: crypto.randomBytes(16).toString('hex'), name, ws, match: null };
      ws.player = p; players.set(p.token, p);
      send(p, { t: 'welcome', token: p.token, id: p.id, name });
      sendUsers(); welcome(p);
      for (const o of lobbyOnly()) if (o !== p) log(o, 'info', name + ' entrou na sala.');
      return;
    }
    if (R.has(on, m.t)) on[m.t](p, m);
  };
  ws.onclose = () => {
    const p = ws.player;
    if (!p || p.ws !== ws) return;
    p.ws = null; // dá um tempo para o jogador recarregar a página ou o Wi-Fi voltar
    p.gone = setTimeout(() => { if (p.match) p.match.quit(p, 'left'); removePlayer(p); }, p.match ? 30000 : 5000);
  };
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\n  A porta ${PORT} já está em uso. Tente outra:  node server.js ${PORT + 1}\n`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  COSMARIUM no ar!\n');
  console.log('  Neste computador:      http://localhost:' + PORT);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list)
    if (a.family === 'IPv4' && !a.internal) console.log('  Outros na mesma rede:  http://' + a.address + ':' + PORT);
  console.log('\n  Deixe esta janela aberta enquanto jogam. Ctrl+C encerra.\n');
});
