/* Som do jogo, todo gerado na hora: nenhum arquivo de áudio. */
const Sound = (() => {
  let ctx = null, master, music, fx, on = true, want = true, next = 0, bar = 0;
  const vol = { music: 50, fx: 100 }; // padrão de quem nunca mexeu; 0 a 100, cada um com o seu controle
  const keep = (k, v) => { try { localStorage.setItem('cosmarium-' + k, v); } catch {} };
  try {
    on = localStorage.getItem('cosmarium-som') !== 'off';
    for (const k in vol) { const v = localStorage.getItem('cosmarium-' + k); if (v !== null && +v >= 0 && +v <= 100) vol[k] = +v; }
  } catch {}
  const gain = k => 1.4 * Math.pow(vol[k] / 100, 2); // curva quadrática: o ouvido percebe como linear

  /* ---------- trilha: acordes longos, baixo suave e notas soltas com eco ---------- */
  const CHORDS = [[45, 57, 60, 64, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 71], [43, 55, 59, 62, 69], [38, 57, 60, 65, 69], [45, 55, 60, 64, 67], [41, 53, 60, 64, 69], [40, 55, 59, 62, 66]];
  const BAR = 8, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function buildMusic(c, out) {
    const len = Math.floor(c.sampleRate * 4), ir = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const rev = c.createConvolver(), wet = c.createGain(), dry = c.createGain(), bus = c.createGain();
    rev.buffer = ir; wet.gain.value = 0.5; dry.gain.value = 0.7;
    bus.connect(dry).connect(out); bus.connect(rev).connect(wet).connect(out);
    const echo = c.createDelay(2), fb = c.createGain(); echo.delayTime.value = 0.75; fb.gain.value = 0.42; echo.connect(fb).connect(echo); echo.connect(bus);
    return { bus, echo };
  }
  function voice(c, out, type, f, t, a, d, vol, cut) {
    const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter();
    o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + d, (a > 0.5 ? 1.1 : 0.7));
    o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + d + 6);
    return o;
  }
  function playBar(c, m, n, t, quick) { // quick: primeiro acorde, entra logo para acompanhar a abertura
    const ch = CHORDS[n % CHORDS.length];
    voice(c, m.bus, 'sine', hz(ch[0]), t, quick ? 0.4 : 1.5, BAR - 1, 0.17, 400);
    ch.slice(1).forEach((k, i) => [-5, 5].forEach(det => { voice(c, m.bus, 'triangle', hz(k), t + i * 0.12, quick ? 0.7 : 2.8, BAR - 0.8, 0.036, 900).detune.value = det; }));
    const steps = [0, 1.5, 3, 3.75, 5.25, 6.75]; // melodia esparsa, nunca igual
    for (const s of steps) if (quick || Math.random() < 0.62) {
      const k = ch[1 + Math.floor(Math.random() * 4)] + (Math.random() < 0.65 ? 12 : 24), at = t + s;
      voice(c, m.bus, 'sine', hz(k), at, 0.02, 0.05, 0.055, 4000); voice(c, m.echo, 'sine', hz(k), at, 0.02, 0.05, 0.035, 3000);
    }
  }

  /* ---------- controle ---------- */
  let bed = null;
  function level() {
    if (!ctx) return; const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(on ? 1 : 0, t, 0.06);
    music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(want ? gain('music') : 0, t, want ? (bar ? 1 : 0.15) : 0.8);
  }
  // Devolve uma promessa: true se o navegador já deixou o som tocar.
  function wake() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); music = ctx.createGain(); fx = ctx.createGain();
        const lim = ctx.createDynamicsCompressor(); master.gain.value = on ? 1 : 0; music.gain.value = 0;
        fx.gain.value = gain('fx'); music.connect(master); fx.connect(master); master.connect(lim).connect(ctx.destination);
        bed = buildMusic(ctx, music); level();
      }
      if (ctx.state === 'running') { tick(); return Promise.resolve(true); }
      const ok = ctx.resume().then(() => { level(); tick(); return true; }, () => false);
      return Promise.race([ok, new Promise(r => setTimeout(r, 400, false))]);
    } catch { return Promise.resolve(false); }
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !want) return;
    const t = ctx.currentTime;
    if (next < t) next = t + 0.1;
    if (next < t + 3) { playBar(ctx, bed, bar, next, !bar); bar++; next += BAR; }
  }
  setInterval(tick, 500);
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true); // o navegador só libera som após um gesto

  /* ---------- efeitos ---------- */
  const TONES = { click: [520, 520, .05, 'square', .04], ok: [520, 880, .12, 'square', .05], no: [170, 120, .15, 'square', .05], laser: [1500, 260, .22, 'sawtooth', .06], launch: [260, 90, .3, 'triangle', .14], hit: [200, 70, .16, 'square', .07], pulse: [90, 900, .5, 'sawtooth', .05], call: [660, 990, .3, 'triangle', .12], warp: [60, 420, 1.6, 'sawtooth', .035], shine: [880, 1760, .9, 'sine', .07] };
  function noise(len, cut, vol, type) {
    const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type; f.frequency.value = cut; g.gain.value = vol; s.connect(f).connect(g).connect(fx); s.start();
  }
  /* Cometas e meteoros: o som acompanha a posição na tela, da esquerda para a direita ou ao contrário,
     cresce ao se aproximar do centro e fica mais grave ao se afastar. */
  let hiss = null; const heard = new Set(), flying = new Set();
  function flyby(c, out, p) {
    if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = c.currentTime + .02, dur = Math.max(.12, p.left), path = p.path(), end = c.createGain(), pan = c.createStereoPanner(), made = [];
    const curve = f => Float32Array.from(path, ([x, y], i) => f(x, y, i / (path.length - 1)));
    const near = (x, y) => Math.exp(-x * x * 2.2) * (Math.abs(y) > 1 ? Math.exp(-(Math.abs(y) - 1) * 4) : 1), dir = Math.sign(path[path.length - 1][0] - path[0][0]) || 1;
    pan.pan.setValueCurveAtTime(curve(x => Math.max(-.85, Math.min(.85, x))), t, dur); pan.connect(end).connect(out);
    const wind = (type, freq, q, vol, shape) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueCurveAtTime(curve((x, y, k) => freq * (1.12 - .5 / (1 + Math.exp(-dir * x * 5)))), t, dur); g.gain.value = 0; g.gain.setValueCurveAtTime(curve((x, y, k) => vol * shape(x, y, k)), t, dur); s.connect(f).connect(g).connect(pan); s.start(t, Math.random()); s.stop(t + dur + .05); made.push(s); };
    const tone = (type, freq, vol, shape, bend) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueCurveAtTime(curve((x, y, k) => freq * bend(x, k)), t, dur); g.gain.value = 0; g.gain.setValueCurveAtTime(curve((x, y, k) => vol * shape(x, y, k)), t, dur); o.connect(g).connect(pan); o.start(t); o.stop(t + dur + .05); made.push(o); };
    if (p.meteor) { const s = (x, y, k) => Math.sin(Math.PI * Math.min(1, k * 1.02)) * (Math.abs(x) < 1.1 ? 1 : .3); wind('bandpass', 3000, 1.2, .2, s); tone('sine', 2300, .02, s, (x, k) => 1 - .62 * k); }
    else { const s = (x, y, k) => near(x, y) * Math.min(1, k * 14 + .02, (1 - k) * 14); wind('bandpass', p.hot ? 420 : 760, .8, p.hot ? .5 : .42, s); wind('lowpass', p.hot ? 170 : 120, .7, p.hot ? .85 : .5, s); if (!p.hot) { tone('sine', 1244, .018, s, x => 1.06 - .12 / (1 + Math.exp(-dir * x * 5))); tone('sine', 1865, .011, s, x => 1.06 - .12 / (1 + Math.exp(-dir * x * 5))); } }
    const h = { stop() { const n = c.currentTime; end.gain.setTargetAtTime(0, n, .12); for (const x of made) x.stop(n + .7); flying.delete(h); } }; made[0].onended = () => flying.delete(h); return h;
  }
  function space(list) { // chamada a cada quadro com o que está no ar; cada passagem toca uma vez
    if (!on || !vol.fx || !ctx || ctx.state !== 'running') return;
    for (const p of list) if (!heard.has(p.id)) { heard.add(p.id); if (heard.size > 60) heard.delete(heard.values().next().value); if (p.left > .1) flying.add(flyby(ctx, fx, p)); }
  }
  const hush = () => { for (const h of [...flying]) h.stop(); };

  const CHORD = { win: [[0, 523], [.14, 659], [.28, 784], [.42, 1047], [.42, 784]], lose: [[0, 392], [.28, 311], [.56, 262], [.56, 131]], even: [[0, 392], [.25, 440], [.5, 392]] };
  function chord(n) { const t = ctx.currentTime; for (const [d, f] of CHORD[n]) for (const [type, v] of [['triangle', .11], ['sine', .06]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d + 1.5); o.connect(g).connect(fx); o.start(t + d); o.stop(t + d + 1.6); } }
  function play(n) {
    if (!on || !ctx || ctx.state !== 'running') return;
    if (CHORD[n]) return chord(n);
    if (n === 'boom') return noise(0.8, 520, 0.5, 'lowpass');
    if (n === 'crash') { noise(0.35, 1900, 0.4, 'bandpass'); noise(0.5, 260, 0.6, 'lowpass'); return; }
    const [a, b, dur, type, vol] = TONES[n], t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(fx); o.start(t); o.stop(t + dur);
  }
  return {
    play, wake, space, hush, get on() { return on; },
    toggle() { on = !on; keep('som', on ? 'on' : 'off'); wake(); level(); },
    volume: k => vol[k],
    setVolume(k, v) {
      vol[k] = v; keep(k, v); if (!on) { on = true; keep('som', 'on'); }
      wake(); if (!ctx) return;
      const t = ctx.currentTime; level(); (k === 'fx' ? fx : music).gain.cancelScheduledValues(t);
      if (k === 'fx') fx.gain.setTargetAtTime(gain('fx'), t, 0.03); else music.gain.setTargetAtTime(want ? gain('music') : 0, t, 0.05);
    },
    music(v) { if (want !== v) { want = v; if (v) next = 0; level(); } },
    debug: { buildMusic, playBar, BAR, flyby, heard, flying, state: () => ({ on, want, ctx: ctx && ctx.state, bars: bar, master: ctx && master.gain.value, music: ctx && music.gain.value, fx: ctx && fx.gain.value }) }
  };
})();
