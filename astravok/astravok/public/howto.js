/* Menu "Como jogar": seis passos animados, o resumo e a entrada do treino. */
const HowTo = (() => {
  const R = Rules, $ = id => document.getElementById(id), TAU = Math.PI * 2;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const STEPS = [
    ['Escolha a nave', ['Suas naves ficam no alto, à esquerda, com um círculo piscando.', 'Clique em uma delas para dar a ordem.'], 'Dica: também dá para clicar na nave pelo painel lateral.'],
    ['Mova', ['O círculo colorido mostra até onde a nave alcança.', 'Clique no lugar para onde ela deve ir.'], 'Dica: naves rápidas têm um círculo maior.'],
    ['Escolha a arma', ['Os dois equipamentos aparecem ao lado da nave.', 'O sinal vermelho de proibido é para não usar nada.'], 'Dica: ícone apagado está recarregando.'],
    ['Mire', ['Clique para dar a direção do tiro. Laser e torpedos seguem em linha reta, então não precisa levar a mira até o inimigo.', 'A granada é diferente: explode onde você clicar.'], 'Dica: com o torpedo, mire para onde o inimigo vai.'],
    ['Finalize a jogada', ['Quando as três naves tiverem ordem, o botão começa a piscar.', 'Clique em Finalizar jogada.'], 'Dica: você tem 1 minuto e 20 segundos por rodada.'],
    ['Veja o combate', ['As seis naves agem ao mesmo tempo.', 'Vence quem destruir a frota inimiga ou estiver melhor depois de 10 rodadas.'], 'Dica: naves que se chocam perdem escudo, até as do mesmo time.'],
    null,
    ['Treino', ['Agora é a sua vez! Jogue uma rodada contra o robô, com ajuda em cada clique.', '1 rodada, frota pronta e sem limite de tempo.'], '']
  ];
  const USE = { laser: 'Quase instantâneo. Mire onde o inimigo está.', torpedo: 'Forte e lento. Mire para onde ele vai.', triple: 'Três torpedos em leque.', grenade: 'Explode no alvo. Atinge aliados também.', pulse: 'Em volta da nave. Inimigo anda a metade.', boom: 'Destrói a nave e atinge tudo em volta.', shield: 'Reduz pela metade o dano recebido.', cloak: 'Some da tela do inimigo por 1 rodada.' };
  let page = 0, raf = 0, start = 0;

  /* ---------- demonstrações animadas ---------- */
  const cv = $('howCanvas'), c = cv.getContext('2d'), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const S = [120, 130], DEST = [390, 250], FOE = [560, 390], UI = '#7db4ff';
  const ship = (cls, race, x, y, a, z = 74) => { const im = Art.shipImage(cls, race); if (!im.complete) return; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.drawImage(im, -z / 2, -z / 2, z, z); c.restore(); c.fillStyle = Art.PAL[race].bar; c.fillRect(x - 27, y + 45, 54, 5); };
  const ring = (x, y, r, col = UI, w = 1.5) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  const line = (a, b, col = UI) => { c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
  const disc = (x, y, r) => { c.fillStyle = 'rgba(31,107,255,.2)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const head = b => Math.atan2(b[1] - S[1], b[0] - S[0]);
  function cursor(from, to, t, t0, t1) { // anda até o alvo e clica
    const k = ease((t - t0) / (t1 - t0)), x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k, u = (t - t1) / .5;
    if (u > 0 && u < 1) ring(x, y, 8 + 26 * u, `rgba(255,210,63,${1 - u})`, 4);
    c.save(); c.translate(x, y); const z = u > 0 && u < .3 ? 1.35 : 1.6; c.scale(z, z); c.beginPath(); [[0, 0], [0, 21], [5.5, 16], [9, 25], [13, 23.5], [9.500, 15], [17, 15]].forEach(p => c.lineTo(...p)); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.fill(); c.stroke(); c.restore(); return [x, y];
  }
  const brackets = () => { c.strokeStyle = UI; c.lineWidth = 2; c.beginPath(); for (const k of [-1, 1]) { c.moveTo(S[0] + k * 46, S[1] - 34); c.lineTo(S[0] + k * 46, S[1] - 46); c.lineTo(S[0] + k * 34, S[1] - 46); } c.stroke(); };
  const mates = (a = .7) => { ship('frigate', 'thalur', 290, 110, a); ship('destroyer', 'thalur', 120, 310, a, 88); };
  const foe = () => ship('frigate', 'kharg', FOE[0], FOE[1], -2.5);
  const icon = (g, x, y, on) => { c.fillStyle = on ? '#fff' : '#1f6bff'; c.fillRect(x - 33, y - 33, 66, 66); c.fillStyle = '#000'; c.fillRect(x - 30, y - 30, 60, 60); const im = Art.iconImage(g); if (im.complete) c.drawImage(im, x - 27, y - 27, 54, 54); };
  const DEMO = [
    t => { const on = t > 1.9; mates(); ship('fighter', 'thalur', ...S, .7); if (on) brackets(); else { c.globalAlpha = .55 + .4 * Math.sin(t * 5); ring(S[0], S[1], 47, UI, 2.500); ring(290, 110, 47, UI, 2.500); ring(120, 310, 52, UI, 2.500); c.globalAlpha = 1; } cursor([520, 380], S, t, .4, 1.8); },
    t => { const k = [[210, 170], DEST], done = t > 2.3; if (!done) disc(...S, 400); mates(); const m = [0, 1].map(i => k[0][i] + (k[1][i] - k[0][i]) * ease((t - .5) / 1.7)); line(S, m); ring(...m, 20); ring(...m, 8); ship('fighter', 'thalur', ...S, head(m)); brackets(); cursor(k[0], k[1], t, .5, 2.2); },
    t => { mates(); line(S, DEST); ring(...DEST, 20); ring(...DEST, 8); ship('fighter', 'thalur', ...S, head(DEST)); brackets(); const L = [S[0] - 84, S[1]]; icon('laser', L[0], L[1], t > 1.7); icon('shield', S[0] + 88, S[1]); icon('none', S[0], S[1] - 88); cursor([420, 330], L, t, .5, 1.9); },
    t => { const m = [0, 1].map(i => [300, 420][i] + (FOE[i] - [300, 420][i]) * ease((t - .5) / 1.7)); disc(...S, Math.hypot(m[0] - S[0], m[1] - S[1])); mates(); foe(); line(S, DEST); ring(...DEST, 20); ring(...DEST, 8); line(S, m); ring(...m, 13); c.beginPath(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(m[0] + x * 8, m[1] + y * 8); c.lineTo(m[0] + x * 24, m[1] + y * 24); } c.stroke(); ship('fighter', 'thalur', ...S, head(DEST)); brackets(); cursor([300, 420], FOE, t, .5, 2.2); },
    t => { const sent = t > 2.2; mates(.5); foe(); ship('fighter', 'thalur', ...S, head(DEST)); line(S, DEST); ring(...DEST, 20); line([290, 110], [470, 130]); ring(470, 130, 20); line([120, 310], [240, 400]); ring(240, 400, 20); const p = .5 + .5 * Math.sin(t * 7); c.fillStyle = sent ? '#222' : '#103580'; c.fillRect(24, 424, 270, 56); c.strokeStyle = sent ? '#555' : `rgba(255,255,255,${.35 + .65 * p})`; c.lineWidth = 4; c.strokeRect(24, 424, 270, 56); c.fillStyle = sent ? '#aaa' : '#fff'; c.font = '30px "Squada One"'; c.textAlign = 'center'; c.fillText(sent ? 'Aguardando...' : 'Finalizar jogada', 159, 462); cursor([460, 280], [200, 455], t, .6, 2.1); },
    t => { const k = ease((t - .3) / 3), at = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], u = t - .3; ship('frigate', 'thalur', ...at([290, 110], [470, 130]), .1); ship('destroyer', 'thalur', ...at([120, 310], [240, 400]), .6, 88); ship('fighter', 'thalur', ...at(S, DEST), head(DEST)); const f = at(FOE, [520, 340]); ship('frigate', 'kharg', ...f, -2.200);
      if (u > 0 && u < .5) { const a = Math.atan2(FOE[1] - S[1], FOE[0] - S[0]), D = Math.hypot(FOE[0] - S[0], FOE[1] - S[1]), q = Math.min(D, u * 1900), p = Math.max(0, u * 1900 - 330); if (p < D) { c.lineCap = 'round'; for (const [w, col] of [[9, 'rgba(40,220,80,.35)'], [3, '#d5ffda']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(S[0] + Math.cos(a) * p, S[1] + Math.sin(a) * p); c.lineTo(S[0] + Math.cos(a) * q, S[1] + Math.sin(a) * q); c.stroke(); } } }
      const h = u - .28; if (h > 0 && h < 1.4) { c.globalAlpha = Math.max(0, 1 - h / 1.4); const g = c.createRadialGradient(FOE[0], FOE[1], 0, FOE[0], FOE[1], 50); g.addColorStop(0, '#fff3bf'); g.addColorStop(.5, 'rgba(255,150,40,.7)'); g.addColorStop(1, 'transparent'); if (h < .5) { c.fillStyle = g; c.fillRect(FOE[0] - 50, FOE[1] - 50, 100, 100); } c.fillStyle = '#fff'; c.font = '34px "Squada One"'; c.textAlign = 'center'; c.fillText('-' + R.GEAR.laser.dmg, FOE[0], FOE[1] - 50 - h * 26); c.globalAlpha = 1; } },
    null,
    t => { mates(); foe(); ship('fighter', 'thalur', ...S, .7); c.save(); c.beginPath(); c.rect(0, 0, 700, 500); c.arc(S[0], S[1], 58, 0, TAU, true); c.fillStyle = 'rgba(0,0,0,.62)'; c.fill('evenodd'); c.restore(); ring(S[0], S[1], 58 + 4 * Math.sin(t * 4), '#ffd23f', 4); c.fillStyle = '#16191f'; c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.fillRect(230, 150, 400, 130); c.strokeRect(230, 150, 400, 130); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '36px "Squada One"'; c.fillText('Clique na sua nave', 256, 200); c.font = '22px "Noto Sans"'; c.fillText('A tela mostra onde clicar.', 256, 242); cursor([430, 420], S, t, .4, 1.9); }
  ];
  function frame(now) {
    raf = requestAnimationFrame(frame); const d = DEMO[page]; if (!d) return;
    const k = cv.width / 700; c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 700, 500);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(220,225,235,${.25 + .3 * Math.abs(Math.sin(i * 7 + now / 1400))})`; c.fillRect(i * 197 % 700, i * 131 % 500, 1.6, 1.6); }
    c.lineCap = 'butt'; d(((now - start) / 1000) % 4.4);
  }

  /* ---------- páginas ---------- */
  function summary() {
    const box = $('howSummary'); if (box.children.length) return;
    const bar = (v, m, cls) => `<div class="bar ${cls}"><i style="width:${v / m * 100}%"></i></div>`, top = k => Math.max(...Object.values(R.SHIPS).map(s => s[k]));
    const tag = g => { const G = R.GEAR[g]; return G.dmg ? `<b class="dm">${G.dmg}${G.spread ? ' x 3' : ''}</b> de dano` : g === 'shield' ? '<b class="df">50%</b> menos dano' : '<b class="df">invisível</b>'; };
    box.innerHTML = `<div class="frame ships">${Object.entries(R.SHIPS).map(([k, s]) => `<div><h2>${s.name}</h2>${Art.ship(k, 'thalur')}<p>Velocidade<span>${s.speed}</span></p>${bar(s.speed, top('speed'), 'v')}<p>Escudo<span>${s.hp}</span></p>${bar(s.hp, top('hp'), 'e')}</div>`).join('')}</div>
      <div class="frame gears">${['laser', 'torpedo', 'triple', 'grenade', 'pulse', 'boom', 'shield', 'cloak'].map(g => `<div>${Art.icon(g)}<div><h2>${R.GEAR[g].name}</h2><p>${tag(g)}</p><p class="u">${USE[g]}</p>${R.GEAR[g].recharge ? '<p class="u rc">Recarga: 1 rodada</p>' : ''}</div></div>`).join('')}</div>
      <p class="note">Cada nave leva 2 equipamentos e usa 1 por rodada. Bater em outra nave tira ${R.CRASH_DAMAGE} de escudo.</p>`;
  }
  function go(n) {
    page = Math.max(0, Math.min(7, n)); start = performance.now();
    const sum = page === 6, sec = $('howto'); sec.classList.toggle('sum', sum);
    $('howTitle').textContent = sum ? '7. Resumo das naves e armas' : 'Como jogar';
    [...$('howNav').children].forEach((b, i) => { b.classList.toggle('on', i === page); b.toggleAttribute('aria-current', i === page); });
    $('howPrev').disabled = page === 0; $('howNext').style.visibility = page === 7 ? 'hidden' : ''; $('btnTrain').style.display = page === 7 ? '' : 'none';
    if (sum) return summary();
    const [t, ps, tip] = STEPS[page]; $('howText').querySelector('h1').textContent = (page + 1) + '. ' + t;
    $('howText').querySelector('.text').replaceChildren(...ps.map(x => el('p', '', x)), ...(tip ? [el('p', 'tip', tip)] : []));
  }
  [1, 2, 3, 4, 5, 6, '7. resumo', '8. treino'].forEach((n, i) => { const b = el('button', i === 6 ? 'w' : i === 7 ? 'w t' : '', n); b.setAttribute('aria-label', 'Item ' + (i + 1)); b.onclick = () => go(i); $('howNav').append(b); });
  $('howPrev').onclick = () => go(page - 1); $('howNext').onclick = () => go(page + 1);
  return {
    open(n = 0) { go(n); const k = Math.min(2, (window.devicePixelRatio || 1)); cv.width = 700 * k; cv.height = 500 * k; if (!raf) raf = requestAnimationFrame(frame); },
    close() { cancelAnimationFrame(raf); raf = 0; }, step: d => go(page + d)
  };
})();
