/* A história do Cosmarium: o texto sobe em perspectiva enquanto o fundo passa pelos quatro planetas.
   Toca sozinha na primeira visita e depois só pelo botão "história" do menu ou por "ver a abertura de novo". */
const Story = (() => {
  const SPEED = 1.3; // 1 = calma, 1.3 = aprovada
  const LOGO = 5, CRAWL = 43, HOLD = 4.6, T0 = LOGO - .6, T2 = T0 + CRAWL + .2, END = T2 + HOLD;
  const ORDER = ['thalur', 'kharg', 'sylvar', 'ignath'], KEY = 'cosmarium-historia';
  const TITLE = 'A guerra pelo domínio das estrelas', LAST = 'O universo aguarda seu comandante.';
  const TEXT = [
    'Há milhares de anos, quatro grandes civilizações dividem o universo conhecido: {thalur}, {kharg}, {sylvar} e {ignath}.',
    'Durante séculos, uma frágil aliança manteve a paz entre os planetas. Mas o equilíbrio foi destruído após a descoberta de uma fonte de energia ancestral, capaz de conceder poder absoluto sobre toda a galáxia.',
    'A ambição despertou antigas rivalidades. Alianças foram rompidas, frotas foram mobilizadas e sistemas inteiros mergulharam no caos.',
    'Agora, em meio à escuridão do espaço, esquadras de combate se preparam para decidir o destino das civilizações.',
    'A guerra começou.'
  ];
  const cl = v => Math.max(0, Math.min(1, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  let box = null;
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
  const mark = () => { try { localStorage.setItem(KEY, '1'); } catch {} };

  function build(label) {
    const e = document.createElement('div'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; e.id = 'story'; if (calm) e.className = 'calm';
    const names = s => s.replace(/\{(\w+)\}/g, (_, r) => `<b style="color:${{ thalur: '#6ea2ff', kharg: '#ff6b5c', sylvar: '#9be35a', ignath: '#ffb03b' }[r]}">${r.toUpperCase()}</b>`);
    e.innerHTML = `<canvas aria-hidden="true"></canvas><div class="shade"></div><div class="lens"><div class="crawl"><div class="words"><h1>COSMARIUM</h1><h2>${TITLE.toUpperCase()}</h2>${TEXT.map((p, i) => `<p>${names(p)}</p>` + (i ? '' : `<div class="row">${ORDER.map(r => Art.emblem(r)).join('')}</div>`)).join('')}</div></div></div><div class="mark"></div><div class="last">${LAST}</div><button class="skip">${calm ? 'Continuar' : label}</button>`;
    const logo = document.getElementById('logo').cloneNode(true); logo.removeAttribute('id'); e.querySelector('.mark').append(logo);
    return { e, calm };
  }
  function play(onEnd, label = 'Pular abertura') {
    if (box) return;
    const { e, calm } = build(label), q = s => e.querySelector(s); box = e; document.body.insertBefore(e, document.getElementById('sound'));
    const cv = q('canvas'), c = cv.getContext('2d'), off = document.createElement('canvas'), oc = off.getContext('2d'), lens = q('.lens'), words = q('.words');
    let t = 0, last = 0, raf = 0, over = false, res = 1.5, slow = 0, n = 0, far = 0, farKey = '';
    ORDER.forEach((k, i) => i && setTimeout(() => !over && Scenery.get(k), 700 + i * 700)); // prepara os outros planetas enquanto o logo aparece

    function sky() {
      const d = Math.min(res, window.devicePixelRatio || 1) * (res < 1 ? res : 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return;
      for (const x of [cv, off]) if (x.width !== w || x.height !== h) { x.width = w; x.height = h; }
      const k = Math.max(w / 1500, h / 960), v = { w: w / k, h: h / k }, put = (x, s) => { x.setTransform(k, 0, 0, k, w / 2 - 640 * k, h / 2 - 480 * k); Scenery.get(s)(x, t + 40, v); };
      const p = cl((t - T0) / (CRAWL - 4)) * 3.999, i = calm ? 0 : Math.floor(p), f = calm ? 0 : sm(.72, 1, p - i);
      put(c, ORDER[i]); if (f > 0 && i < 3) { put(oc, ORDER[i + 1]); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = f; c.drawImage(off, 0, 0); c.globalAlpha = 1; }
    }
    function travel() { // distância exata para a última linha sumir no alto, em qualquer tela
      const key = lens.clientWidth + 'x' + lens.clientHeight + 'x' + words.offsetHeight; if (key === farKey) return far; farKey = key;
      let a = 0, b = words.offsetHeight + lens.clientHeight * 6; const top = lens.getBoundingClientRect().top + lens.clientHeight * .2;
      for (let i = 0; i < 22; i++) { far = (a + b) / 2; words.style.transform = `translateY(${-far}px)`; if (words.lastElementChild.getBoundingClientRect().bottom > top) a = far; else b = far; }
      return far;
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = last ? (now - last) / 1000 : 0; last = now;
      if (!over && !calm) t += Math.min(.1, dt) * SPEED;
      if (res > .7 && dt < .4) { slow += dt > .034; if (++n >= 60) { if (slow > 40) res = .7; n = slow = 0; } } // aparelho lento: fundo mais leve
      sky(); if (calm) return;
      const mark = q('.mark'), last2 = q('.last'), z = t - T2;
      mark.style.opacity = sm(.4, 1.8, t) * (1 - sm(LOGO - 1.2, LOGO, t)); mark.style.transform = `translate(-50%,-50%) scale(${.92 + .1 * cl(t / LOGO)})`; mark.style.filter = `brightness(${1 + 1.6 * Math.exp(-Math.pow((t - 1.9) / .35, 2))})`;
      words.style.transform = `translateY(${-(t - T0) / CRAWL * travel()}px)`; lens.style.opacity = 1 - sm(T2 - 1, T2, t);
      last2.style.opacity = sm(.2, 1.5, z); last2.style.transform = `scale(${1 + .05 * cl(z / HOLD)})`;
      if (t >= END) leave();
    }
    function leave() {
      if (over) return; over = true; mark(); e.classList.add('out'); removeEventListener('keydown', key, true); onEnd();
      setTimeout(() => { cancelAnimationFrame(raf); e.remove(); box = null; }, 1700);
    }
    const key = ev => { const free = ev.key === 'Escape' ? !document.querySelector('#vol.on') : ['Enter', ' '].includes(ev.key) && !ev.target.closest('#sound, #vol'); if (free && !ev.repeat) { ev.preventDefault(); ev.stopPropagation(); leave(); } };
    addEventListener('keydown', key, true);
    q('.skip').onclick = leave;
    raf = requestAnimationFrame(frame);
  }
  return { play, seen, mark, prepare() { Scenery.get('thalur'); } };
})();
