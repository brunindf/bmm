/* Menus, sala, hangar e conexão com o servidor. */
(() => {
  const $ = id => document.getElementById(id), R = Rules;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
  let ws = null, me = null, screen = 'home', picked = null, deadline = 0, wantName = null, retry = 0;

  function show(name) {
    screen = name; Finale.stop(); Sound.hush();
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === name));
    document.body.classList.toggle('dark', name === 'battle'); Backdrop.show(name); fit();
    Sound.music(!['battle', 'result'].includes(name)); // a trilha acompanha tudo até o fim da escolha das naves
    if (name !== 'howto') HowTo.close();
    if (name !== 'battle') { Training.stop(); Battle.stop(); $('comm').classList.remove('on'); }
  }
  function fit() {
    const w = document.body.clientWidth, h = document.body.clientHeight, root = document.documentElement.style, hud = $('hud');
    let k = Math.min(w / 1280, h / 960);
    hud.classList.toggle('on', screen === 'battle');
    if (screen === 'battle') {
      // O HUD nunca cobre as naves: vai para as laterais ou para faixas em cima e embaixo,
      // o que deixar o mapa maior neste formato de tela.
      const u = Math.max(.62, Math.min(1.3, w / 1600, h / 900)), sw = 200 * u, sh = 88 * u;
      const a = Math.min((w - 2 * sw) / 1280, h / 960), b = Math.min(w / 1280, (h - 2 * sh) / 960), side = a >= b;
      k = Math.max(.1, a, b); hud.classList.toggle('lateral', side); hud.classList.toggle('stack', !side);
      const under = (h - 960 * k) / 2 - (side ? 0 : sh);
      root.setProperty('--u', u); root.setProperty('--hint', (side ? 0 : sh) + (under > 34 ? under - 30 : 6) + 'px');
      root.setProperty('--hintx', side ? sw + 'px' : '10px'); root.setProperty('--mz', Math.max(1, Math.min(1.9, .62 / k)));
    }
    $('stage').style.transform = `scale(${k}) translate(-50%,-50%)`;
    root.setProperty('--k', k); Battle.resize(k);
  }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));

  /* ---------- som ---------- */
  const sfx = Sound.play;
  function drawSound() {
    $('sound').classList.toggle('off', !Sound.on); $('mute').textContent = Sound.on ? 'Desligar tudo' : 'Ligar o som';
    for (const [id, k] of [['volMusic', 'music'], ['volFx', 'fx']]) { $(id).value = Sound.volume(k); $(id).nextElementSibling.textContent = Sound.volume(k) + '%'; }
  }
  const panel = v => { $('vol').classList.toggle('on', v); $('sound').setAttribute('aria-expanded', $('vol').classList.contains('on')); };
  $('sound').onclick = () => panel();
  $('mute').onclick = () => { Sound.toggle(); drawSound(); };
  $('volMusic').oninput = e => { Sound.setVolume('music', +e.target.value); drawSound(); };
  $('volFx').oninput = e => { Sound.setVolume('fx', +e.target.value); drawSound(); };
  $('volFx').onchange = () => sfx('laser'); // amostra do volume escolhido
  addEventListener('pointerdown', e => { if (!e.target.closest('#vol, #sound')) panel(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') panel(false); });
  drawSound();
  document.querySelectorAll('button.cut').forEach(b => b.addEventListener('click', () => sfx('click')));

  /* ---------- tutorial ---------- */
  let page = 0;
  function tutorial(n) {
    page = (n + Tutorial.length) % Tutorial.length;
    const p = Tutorial[page], box = $('tutBox');
    $('tutArt').innerHTML = p.art(); $('tutCount').textContent = (page + 1) + ' de ' + Tutorial.length;
    box.querySelector('h1').textContent = p.title;
    const t = box.querySelector('.text'); t.replaceChildren(...p.ps.map(x => el('p', '', x)));
    const data = p.data ? p.data() : [];
    if (data.length) { const dl = el('dl'); for (const [k, v] of data) dl.append(el('dt', '', k), el('dd', '', v)); t.append(dl); }
  }
  $('btnTutorial').onclick = () => { tutorial(0); show('tutorial'); };
  $('tutPrev').onclick = () => tutorial(page - 1);
  $('tutNext').onclick = () => tutorial(page + 1);
  $('tutMenu').onclick = () => show('home');
  addEventListener('keydown', e => { if (screen === 'tutorial' && e.target.tagName !== 'INPUT') { if (e.key === 'ArrowRight') tutorial(page + 1); if (e.key === 'ArrowLeft') tutorial(page - 1); if (e.key === 'Escape') show('home'); } });

  /* ---------- atualizações ---------- */
  const KIND = { novo: 'Novo', melhor: 'Melhoria', certo: 'Correção' };
  document.querySelector('#news .list').append(...News.map((n, i) => {
    const a = el('article', i ? '' : 'top'), h = el('h2'), u = el('ul'); h.append(el('b', '', n.v), el('span', '', n.title)); if (!i) h.append(el('i', '', 'versão atual'));
    u.append(...n.list.map(([k, t]) => { const l = el('li'); l.append(el('em', k, KIND[k]), el('span', '', t)); return l; })); a.append(h, u); return a;
  }));
  $('btnNews').onclick = () => { show('news'); const l = document.querySelector('#news .list'); l.scrollTop = 0; l.focus({ focusVisible: false }); }; $('newsMenu').onclick = () => show('home');
  addEventListener('keydown', e => { if (screen === 'news' && e.key === 'Escape' && !document.querySelector('#vol.on')) show('home'); });

  /* ---------- como jogar e treino ---------- */
  const howto = n => { show('howto'); HowTo.open(n); };
  function train() {
    show('battle'); deadline = 0; paint('thalur');
    Training.start(r => {
      show('trained'); sfx('ok');
      const li = (ok, t) => { const e = el('li', ok ? 'yes' : '', t); return e; };
      document.querySelector('#trained ul').replaceChildren(li(r.moved > 0, r.moved === 1 ? 'Moveu 1 nave' : 'Moveu ' + r.moved + ' naves'),
        li(r.dmg > 0, r.dmg ? 'Escolheu a arma e acertou o inimigo: ' + r.dmg + ' de dano' : r.shots ? 'Os tiros não acertaram desta vez' : 'Nenhum tiro disparado desta vez'), li(true, 'Finalizou a jogada e viu o combate'));
    });
  }
  $('btnStory').onclick = () => { document.body.classList.add('opening'); Story.play(() => document.body.classList.remove('opening'), 'Voltar ao menu'); };
  $('btnHow').onclick = () => howto(0); $('howMenu').onclick = () => show('home'); $('btnTrain').onclick = train;
  $('leaveTrain').onclick = () => howto(7); $('trainAgain').onclick = train; $('trainMenu').onclick = () => show('home'); $('trainBattle').onclick = () => openNick();
  addEventListener('keydown', e => { if (screen === 'howto' && e.target.tagName !== 'INPUT') { if (e.key === 'ArrowRight') HowTo.step(1); if (e.key === 'ArrowLeft') HowTo.step(-1); if (e.key === 'Escape') show('home'); } });

  /* ---------- conexão ---------- */
  const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  function connect() {
    const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    s.onopen = () => {
      retry = 0; $('lost').classList.remove('on');
      const token = store.get('token');
      if (token) send({ t: 'resume', token }); else if (wantName) send({ t: 'join', name: wantName });
    };
    s.onmessage = e => { const m = JSON.parse(e.data); if (handlers[m.t]) handlers[m.t](m); };
    s.onclose = () => {
      if (ws !== s) return;
      ws = null;
      if (me || wantName) { $('lost').classList.add('on'); setTimeout(() => { if (!ws) connect(); }, Math.min(4000, 500 * ++retry)); }
    };
  }
  function openNick() { if (me) { show('lobby'); send({ t: 'lobby' }); return; } show('nick'); $('nickError').textContent = ''; $('nickInput').focus(); }
  $('btnBattle').onclick = openNick;
  $('nickMenu').onclick = () => show('home');
  document.querySelector('#nick form').onsubmit = e => {
    e.preventDefault();
    const n = $('nickInput').value.trim();
    if (!n) { $('nickError').textContent = 'Escreva um apelido para entrar.'; return; }
    wantName = n;
    if (ws && ws.readyState === 1) send({ t: 'join', name: n }); else if (!ws) connect();
  };
  function logout() { store.set('token', null); me = null; wantName = null; const s = ws; ws = null; if (s) s.close(); }

  /* ---------- sala ---------- */
  function addLog(box, node) { const low = box.scrollHeight - box.scrollTop - box.clientHeight < 60; box.append(node); while (box.children.length > 200) box.firstChild.remove(); if (low) box.scrollTop = box.scrollHeight; }
  function lobbyLine(m) {
    const box = $('lobbyLog');
    if (m.k === 'motd') {
      box.replaceChildren();
      addLog(box, el('div', 'ok', 'Bem-vindo à sala, comandante ' + me.name + '!'));
      addLog(box, el('div', 'rule', '='.repeat(36))); addLog(box, el('div', 'title', 'COSMARIUM')); addLog(box, el('div', 'rule', '='.repeat(36)));
      addLog(box, el('div', 'info', `Pilotos na sala: ${m.humans} humano(s) | ${m.bots} bot(s) | Em batalha: ${m.busy}`));
      return addLog(box, el('div', 'info', 'Clique em um piloto ao lado para desafiar. Digite /help para ver os comandos.'));
    }
    const d = el('div', m.k);
    if (m.k === 'chat') d.append(el('b', '', m.from + ': '), m.text);
    else if (m.k === 'link') { const b = el('button', '', 'aqui'); b.onclick = () => send({ t: 'accept', id: m.id }); d.append(m.text + ' Clique ', b, ' para jogar.'); sfx('call'); }
    else d.textContent = m.text;
    addLog(box, d);
  }
  let users = [];
  function drawUsers() {
    if (!users.some(u => u.id === picked && !u.busy)) picked = null; // entrou em batalha: tira da seleção
    $('users').replaceChildren(...users.map(u => {
      const mine = me && u.id === me.id, b = el('button', (u.bot ? 'bot ' : '') + (mine ? 'me ' : '') + (u.busy ? 'busy ' : '') + (picked === u.id ? 'sel' : ''));
      b.append(el('span', 'nm', u.name + (mine ? ' (você)' : '')), el('span', 'st', u.busy ? 'em batalha' : mine ? '' : u.bot ? 'robô' : 'livre'));
      if (u.busy) b.title = u.name + ' está em batalha. Espere terminar para desafiar.';
      b.disabled = mine || u.busy;
      b.onclick = () => { picked = u.id; sfx('click'); drawUsers(); };
      b.ondblclick = () => send({ t: 'challenge', id: u.id });
      return b;
    }));
    $('btnChallenge').disabled = picked === null;
  }
  $('users').addEventListener('dblclick', () => { if (picked !== null) send({ t: 'challenge', id: picked }); });
  $('btnChallenge').onclick = () => send({ t: 'challenge', id: picked });
  $('lobbyForm').onsubmit = e => { e.preventDefault(); const i = $('lobbyInput'); if (i.value.trim()) send({ t: 'chat', text: i.value }); i.value = ''; };
  $('lobbyMenu').onclick = () => { send({ t: 'leave' }); logout(); show('home'); };

  /* ---------- planeta ---------- */
  function paint(race) { const p = Art.PAL[race], s = document.documentElement.style; s.setProperty('--acc', p.ui); s.setProperty('--txt', p.uiText); s.setProperty('--panel', p.panel); s.setProperty('--ink', p.ink); }
  function versus(m) { document.querySelectorAll('.versus').forEach(v => v.textContent = m.names[m.side] + ' contra ' + m.names[1 - m.side]); }
  function drawRace(m) {
    const box = $('raceBox'); box.classList.toggle('done', !!m.mine);
    document.querySelector('#race .hint').textContent = m.mine ? 'Aguardando o adversário escolher...' : 'Escolha o planeta que sua equipe vai defender.';
    box.replaceChildren(...m.options.map(r => { const b = el('button', m.mine === r ? 'sel' : ''); b.innerHTML = Art.emblem(r); b.setAttribute('aria-label', R.RACES[r].name); b.disabled = !!m.mine; b.onclick = () => { sfx('ok'); send({ t: 'race', race: r }); drawRace({ ...m, mine: r }); }; return b; }));
  }

  /* ---------- hangar ---------- */
  let fleet = [], now = 0, race = 'thalur', ready = false;
  const complete = f => f.cls && f.gear[0] && f.gear[1];
  const fleetHint = t => { document.querySelector('#fleet .hint').textContent = t; };
  function drawFleet() {
    const bays = $('bays');
    if (!bays.children.length) for (let i = 0; i < 3; i++) {
      const b = el('div', 'bay'); b.style.top = (94 + i * 266) + 'px';
      b.innerHTML = '<div class="side"></div><div class="frame"><div class="in"></div><div class="doors"><div class="door l"></div><div class="door r"></div></div></div><div class="lamp"></div>';
      b.querySelector('.side').textContent = 'Nave ' + (i + 1); bays.append(b);
    }
    [...bays.children].forEach((b, i) => {
      const f = fleet[i], ok = complete(f), cur = i === now && !ready, open = cur || ok;
      b.className = 'bay' + (open ? ' open' : '') + (ok ? ' done' : '') + (cur ? ' now' : '');
      const emb = b.querySelector('.door.r'); if (emb.dataset.r !== race) { emb.dataset.r = race; emb.innerHTML = Art.emblem(race); }
      const box = b.querySelector('.in'); box.replaceChildren(); if (!open) return;
      if (ok && !cur) {
        const d = el('div', 'ok3'); d.innerHTML = Art.ship(f.cls, race); const name = R.SHIPS[f.cls].name;
        f.gear.forEach((g, k) => { const x = el('div', 'g'); x.innerHTML = Art.icon(g); const t = el('span'); if (!k) t.append(el('b', '', name)); t.append(R.GEAR[g].name); x.append(t); d.append(x); });
        const c = el('button', '', 'trocar'); c.onclick = () => { fleet[i] = { cls: null, gear: [null, null] }; now = i; push(); }; if (!ready) d.append(c); box.append(d);
      } else if (!f.cls) {
        const d = el('div', 'classes');
        for (const [k, s] of Object.entries(R.SHIPS)) { const x = el('button'); x.append(el('b', '', s.name)); x.insertAdjacentHTML('beforeend', Art.ship(k, race)); x.append(el('div', '', 'Escudo: ' + s.hp), el('div', '', 'Velocidade: ' + s.speed)); x.onclick = () => { f.cls = k; sfx('click'); push(); }; d.append(x); }
        box.append(d);
      } else {
        const d = el('div', 'arms'), keys = ['laser', 'torpedo', 'triple', 'pulse', 'shield', 'cloak', 'boom', 'grenade'];
        const set = k => { const s = el('div', 'set'); for (const g of keys) { const G = R.GEAR[g], x = el('button', f.gear[k] === g ? 'sel' : ''); x.innerHTML = Art.icon(g); x.setAttribute('aria-label', G.name); const info = G.name + (G.dmg ? ' - dano ' + G.dmg + (g === 'triple' ? ' cada' : '') : g === 'shield' ? ' - corta o dano pela metade por 1 rodada' : ' - invisível por 1 rodada'); x.onmouseenter = x.onfocus = () => fleetHint(info); x.onclick = () => { f.gear[k] = g; sfx('click'); push(); }; s.append(x); } return s; };
        const mid = el('div', 'mid', R.SHIPS[f.cls].name); mid.insertAdjacentHTML('beforeend', Art.ship(f.cls, race) + f.gear.map(g => `<i>${g ? Art.icon(g) : '?'}</i>`).join(''));
        const re = el('button', '', 'outra nave'); re.style.bottom = '58px'; re.onclick = () => { f.cls = null; f.gear = [null, null]; push(); }; mid.append(re);
        d.append(set(0), mid, set(1)); box.append(d);
      }
    });
    $('btnReady').disabled = ready || !fleet.every(complete);
    fleetHint(ready ? 'Frota pronta. Aguardando o adversário...' : now > 2 ? 'Confira sua frota e clique em pronto.' : fleet[now].cls ? 'Escolha um equipamento de cada lado da nave.' : 'Escolha a nave ' + (now + 1) + '.');
  }
  function push() { if (now < 3 && complete(fleet[now])) { sfx('ok'); const n = fleet.findIndex(f => !complete(f)); now = n < 0 ? 3 : n; } send({ t: 'draft', fleet }); drawFleet(); }
  $('btnReady').onclick = () => { ready = true; send({ t: 'ready', fleet }); drawFleet(); };

  /* ---------- comunicador ---------- */
  let toastT = 0;
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4000); }
  $('commClose').onclick = () => $('comm').classList.remove('on');
  document.querySelector('#comm form').onsubmit = e => { e.preventDefault(); const i = document.querySelector('#comm input'); if (i.value.trim()) send({ t: 'chat', text: i.value }); i.value = ''; };
  Battle.init({ send: m => Training.on ? Training.send(m) : send(m), sfx, toast, openComm() { $('comm').classList.add('on'); document.querySelector('#comm input').focus(); } });

  /* ---------- mensagens do servidor ---------- */
  const time = m => { deadline = performance.now() + m.ms; };
  const handlers = {
    welcome(m) { me = m; wantName = m.name; store.set('token', m.token); if (!m.inMatch) show('lobby'); drawUsers(); },
    expired() { store.set('token', null); const n = me && me.name; me = null; if (n) { wantName = n; send({ t: 'join', name: n }); } },
    replaced() { me = null; wantName = null; const s = ws; ws = null; if (s) s.close(); show('home'); },
    error(m) { wantName = null; show('nick'); $('nickError').textContent = m.text; $('nickInput').focus(); },
    users(m) { users = m.list; drawUsers(); },
    log(m) {
      if (m.battle || (screen !== 'lobby' && m.k !== 'motd' && ['race', 'fleet', 'battle'].includes(screen))) {
        const d = el('div', m.k); if (m.from) d.append(el('b', '', m.from + ': ')); d.append(m.text); addLog($('commLog'), d);
        if (!$('comm').classList.contains('on')) { if (screen === 'battle') toast((m.from ? m.from + ': ' : '') + m.text); if (m.from) sfx('call'); }
      } else lobbyLine(m);
    },
    race(m) { time(m); versus(m); $('commLog').replaceChildren(); show('race'); drawRace(m); },
    fleet(m) {
      time(m); versus(m); race = m.race; paint(race); ready = m.ready; Battle.preload(m.scene);
      const d = Array.isArray(m.draft) ? m.draft : [];
      fleet = [0, 1, 2].map(i => d[i] || { cls: null, gear: [null, null] });
      const n = fleet.findIndex(f => !complete(f)); now = n < 0 ? 3 : n;
      const def = m.scene === m.race; document.querySelectorAll('#fleet .versus').forEach(v => { const s = el('span', '', def ? 'defenda ' + R.RACES[m.scene].name : 'ataque ' + R.RACES[m.scene].name); s.style.color = Art.PAL[m.scene].uiText; v.append(' | ', s); });
      show('fleet'); drawFleet();
    },
    plan(m) { time(m); paint(m.races[m.side]); if (screen !== 'battle') show('battle'); Battle.plan(m); },
    exec(m) { deadline = 0; paint(m.races[m.side]); if (screen !== 'battle') show('battle'); Battle.exec(m); },
    final(m) { if (m.foe && !m.mine) Battle.foeReady(); },
    end(m) {
      const fought = screen === 'battle' && m.scene && m.ships && m.ships.length; show('result'); deadline = 0;
      const win = m.winner === m.side, foe = m.names[1 - m.side], box = document.querySelector('#result .frame');
      box.querySelector('h1').textContent = m.winner < 0 ? 'Empate' : win ? 'Vitória!' : 'Derrota';
      const why = { fleet: m.winner < 0 ? 'As duas frotas se destruíram na rodada ' + m.round + '.' : (win ? 'A frota de ' + foe : 'Sua frota') + ' foi destruída na rodada ' + m.round + '.',
        rounds: 'Fim das ' + R.ROUNDS + ' rodadas.', surrender: win ? foe + ' se rendeu.' : 'Você se rendeu.', left: win ? foe + ' saiu da partida.' : 'Você saiu da partida.' }[m.reason];
      box.querySelector('.text').replaceChildren(el('p', '', why));
      if (fought) { const [h, p] = Finale.words(m), e = el('p', 'fate', h.replace(/!$/, '') + '. ' + p); e.style.color = Art.PAL[m.winner < 0 ? m.scene : m.races[m.winner]].uiText; box.querySelector('.text').append(e); }
      const t = box.querySelector('.table'); t.replaceChildren(...['Comandante', 'Naves', 'Escudo total'].map(x => el('span', '', x)));
      for (const i of [m.side, 1 - m.side]) t.append(el('span', '', m.names[i] + (m.races[i] ? ' (' + R.RACES[m.races[i]].name + ')' : '')), el('span', '', m.n[i]), el('span', '', m.hp[i]));
      if (fought) Finale.play(m, () => $('btnLobby').focus({ focusVisible: false })); else sfx(win ? 'ok' : 'no');
    }
  };
  $('btnLobby').onclick = () => { show('lobby'); send({ t: 'lobby' }); };

  setInterval(() => {
    const s = deadline ? Math.max(0, Math.ceil((deadline - performance.now()) / 1000)) : null;
    const t = s === null ? (screen === 'battle' ? 'combate' : '') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    document.querySelectorAll('.clock').forEach(c => { c.textContent = t; });
    if (!Training.on) $('battleClock').textContent = t; $('battleClock').classList.toggle('word', s === null); $('battleClock').classList.toggle('low', s !== null && s <= 10);
  }, 200);

  fit(); show('home');
  if (document.fonts) document.fonts.ready.then(fit);
  // quem recarrega a página no meio do jogo volta direto, sem rever a abertura
  if (store.get('token')) { $('intro').remove(); connect(); } else {
    const ready = () => document.body.classList.remove('opening'), first = !Story.seen();
    if (first) Story.prepare();
    Intro.play(sfx, !first, how => { if (how === 'end') Story.play(ready); else { if (how === 'skip') Story.mark(); ready(); } });
  }
})();
