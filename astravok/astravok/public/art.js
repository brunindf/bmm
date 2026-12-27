/* Toda a arte do jogo é desenhada em SVG aqui: nenhuma imagem externa. */
const Art = (() => {
  const PAL = {
    thalur: { hull: '#e9eef8', shade: '#b4bfd4', dark: '#66728c', acc: '#1b49ff', lite: '#6cc0ff', ui: '#1f6bff', uiText: '#7db4ff', bar: '#2f7bff', panel: '#4d5a8c', ink: '#fff' },
    sylvar: { hull: '#f5f8ee', shade: '#c4d0b2', dark: '#75845f', acc: '#17851f', lite: '#93e650', ui: '#00d800', uiText: '#4dff4d', bar: '#00cc00', panel: '#2a7a30', ink: '#fff' },
    kharg:  { hull: '#98989e', shade: '#717177', dark: '#424248', acc: '#c81414', lite: '#ff6a58', ui: '#ff2a1a', uiText: '#ff7a6c', bar: '#e02214', panel: '#8c4644', ink: '#fff' },
    ignath: { hull: '#756f68', shade: '#554f4a', dark: '#312d2a', acc: '#d97700', lite: '#ffc64a', ui: '#ff9500', uiText: '#ffb74d', bar: '#ef8b00', panel: '#96682a', ink: '#fff' }
  };
  const mirror = s => `<g>${s}</g><g transform="scale(-1,1)">${s}</g>`;

  // Naves vistas de cima, com o bico para o alto, em um quadro de -50 a 50.
  const HULL = {
    interceptor: c => mirror(
      `<path d="M7 8 L36 -20 L43 -17 L41 2 L9 27Z" fill="${c.hull}"/><path d="M9 18 L41 -4 L41 2 L9 27Z" fill="${c.shade}"/>
       <path d="M36 -20 L43 -17 L42 -8 L33 -16Z" fill="${c.acc}"/><path d="M4 28 L14 42 L6 40 L3 34Z" fill="${c.dark}"/>`) +
      `<path d="M0 -46 L7 -16 L10 20 L5 35 L-5 35 L-10 20 L-7 -16Z" fill="${c.hull}"/><path d="M0 -46 L7 -16 L10 20 L5 35 L0 35Z" fill="${c.shade}"/>
       <path d="M0 -24 L5 -8 L4 8 L-4 8 L-5 -8Z" fill="${c.acc}"/><path d="M0 -20 L-3 -7 L-2 3 L0 3Z" fill="${c.lite}" stroke="none"/>`,
    fighter: c => mirror(
      `<path d="M8 -12 L43 24 L43 34 L12 26Z" fill="${c.hull}"/><path d="M10 14 L43 29 L43 34 L12 26Z" fill="${c.shade}"/>
       <rect x="24" y="-18" width="6" height="34" rx="2" fill="${c.dark}"/><rect x="25" y="-24" width="4" height="8" fill="${c.lite}"/>
       <path d="M9 22 L20 44 L10 41Z" fill="${c.acc}"/>`) +
      `<path d="M0 -42 L11 -14 L13 30 L6 38 L-6 38 L-13 30 L-11 -14Z" fill="${c.hull}"/><path d="M0 -42 L11 -14 L13 30 L6 38 L0 38Z" fill="${c.shade}"/>
       <path d="M0 -28 L6 -12 L0 -2 L-6 -12Z" fill="${c.acc}"/><path d="M0 -24 L-3 -12 L0 -7Z" fill="${c.lite}" stroke="none"/>
       <path d="M-5 8 H5 M-6 15 H6 M-6 22 H6" stroke="${c.dark}" stroke-width="2.4"/>`,
    frigate: c => mirror(
      `<path d="M8 2 L30 10 L30 20 L8 18Z" fill="${c.shade}"/><path d="M26 -8 L33 -14 L39 -8 L39 34 L35 40 L29 40 L26 34Z" fill="${c.hull}"/>
       <path d="M33 -14 L39 -8 L39 34 L35 40 L33 40Z" fill="${c.shade}"/><rect x="28" y="2" width="9" height="5" fill="${c.acc}"/><rect x="28" y="22" width="9" height="5" fill="${c.acc}"/>`) +
      `<path d="M-20 -44 L20 -44 L26 -34 L11 -20 L11 34 L6 42 L-6 42 L-11 34 L-11 -20 L-26 -34Z" fill="${c.hull}"/>
       <path d="M0 -44 L20 -44 L26 -34 L11 -20 L11 34 L6 42 L0 42Z" fill="${c.shade}"/>
       <path d="M-14 -38 H14 L17 -33 L9 -28 H-9 L-17 -33Z" fill="${c.acc}"/><path d="M-12 -36 H4 L2 -32 H-13Z" fill="${c.lite}" stroke="none"/>
       <path d="M-5 -12 H5 V26 H-5Z" fill="${c.dark}"/><path d="M-3 -6 H3 M-3 2 H3 M-3 10 H3 M-3 18 H3" stroke="${c.lite}" stroke-width="2"/>`,
    cruiser: c => mirror(
      `<path d="M14 -22 L38 -30 L46 -18 L46 14 L34 26 L16 20Z" fill="${c.hull}"/><path d="M30 -27 L38 -30 L46 -18 L46 14 L34 26 L30 25Z" fill="${c.shade}"/>
       <path d="M22 -14 L36 -18 L36 -10 L22 -6Z" fill="${c.acc}"/><path d="M22 0 L36 -4 L36 4 L22 8Z" fill="${c.acc}"/>
       <rect x="36" y="-42" width="5" height="16" fill="${c.dark}"/><path d="M12 24 L26 28 L22 42 L12 38Z" fill="${c.dark}"/>`) +
      `<path d="M-9 -44 L9 -44 L18 -24 L18 26 L9 44 L-9 44 L-18 26 L-18 -24Z" fill="${c.hull}"/><path d="M0 -44 L9 -44 L18 -24 L18 26 L9 44 L0 44Z" fill="${c.shade}"/>
       <path d="M-7 -30 L7 -30 L11 -18 L0 -8 L-11 -18Z" fill="${c.acc}"/><path d="M-5 -27 L2 -27 L0 -16 L-7 -19Z" fill="${c.lite}" stroke="none"/>
       <rect x="-10" y="2" width="20" height="9" fill="${c.dark}"/><rect x="-10" y="17" width="20" height="9" fill="${c.dark}"/>`,
    destroyer: c => mirror(
      `<path d="M5 -20 L12 -48 L24 -48 L44 16 L48 34 L34 40 L5 30Z" fill="${c.hull}"/><path d="M20 -48 L24 -48 L44 16 L48 34 L34 40Z" fill="${c.shade}"/>
       <path d="M13 -42 L19 -42 L24 -22 L15 -22Z" fill="${c.acc}"/><path d="M14 -40 L16 -40 L18 -26 L16 -26Z" fill="${c.lite}" stroke="none"/>
       <path d="M22 -6 L31 14 L22 18Z" fill="${c.dark}"/><path d="M14 32 L30 38 L28 48 L16 46Z" fill="${c.dark}"/>`) +
      `<path d="M-12 -18 L12 -18 L15 24 L8 42 L-8 42 L-15 24Z" fill="${c.hull}"/><path d="M0 -18 L12 -18 L15 24 L8 42 L0 42Z" fill="${c.shade}"/>
       <path d="M0 -8 L9 2 L9 14 L0 22 L-9 14 L-9 2Z" fill="${c.acc}"/><path d="M0 -4 L-6 3 L-6 10 L0 8Z" fill="${c.lite}" stroke="none"/>
       <path d="M-7 29 H7 M-6 35 H6" stroke="${c.dark}" stroke-width="2.6"/>`
  };
  const ship = (cls, race, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -52 104 104" width="200" height="200" ${attrs}><g stroke="#16181d" stroke-width="1.6" stroke-linejoin="round">${HULL[cls](PAL[race])}</g></svg>`;

  // Emblemas dos quatro planetas.
  const MARK = {
    thalur: `<path d="M100 8 C128 48 160 76 160 108 A60 56 0 0 1 40 108 C40 76 72 48 100 8Z" fill="#0b2bb8" stroke="#fff" stroke-width="5"/>
      <path d="M46 98 q13.5 -14 27 0 t27 0 t27 0 t27 0" fill="none" stroke="#fff" stroke-width="7"/><path d="M47 120 q13 -14 26.500 0 t26.500 0 t26.500 0 t26.500 0" fill="none" stroke="#8fc4ff" stroke-width="7"/><path d="M62 141 q9.500 -11 19 0 t19 0 t19 0 t19 0" fill="none" stroke="#3d7bff" stroke-width="7"/>`,
    kharg: `<path d="M62 14 H138 L176 52 V124 L138 162 H62 L24 124 V52Z" fill="#a80d0d" stroke="#fff" stroke-width="5"/>
      <path d="M36 128 L74 58 L92 88 L118 34 L164 128Z" fill="#222" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M118 34 L164 128 H128 L112 76Z" fill="#777"/><path d="M74 58 L92 88 L84 128 H70Z" fill="#777"/><path d="M50 142 H150" stroke="#fff" stroke-width="6"/>`,
    sylvar: [0, 120, 240].map(a => `<path transform="rotate(${a} 100 90)" d="M100 88 C66 66 70 28 100 6 C130 28 134 66 100 88Z" fill="#4c8f24" stroke="#fff" stroke-width="5"/><path transform="rotate(${a} 100 90)" d="M100 78 V32 M100 60 L112 46 M100 60 L88 46" stroke="#c9f09a" stroke-width="4" fill="none"/>`).join('') + `<circle cx="100" cy="90" r="17" fill="#222" stroke="#fff" stroke-width="5"/>`,
    ignath: `<path d="M104 6 C112 42 150 62 146 106 A46 48 0 0 1 54 110 C52 84 68 74 72 50 C82 58 86 66 88 76 C98 58 104 34 104 6Z" fill="#f08a00" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
      <path d="M102 74 C106 92 124 100 122 122 A22 24 0 0 1 78 124 C78 108 92 100 102 74Z" fill="#ffe08a"/><ellipse cx="100" cy="112" rx="82" ry="20" transform="rotate(-16 100 112)" fill="none" stroke="#fff" stroke-width="6"/>`
  };
  const emblem = (race, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 224" ${attrs}>${MARK[race]}<text x="100" y="214" text-anchor="middle" font-family="Squada One" font-size="50" textLength="150" fill="#2b2b2b" stroke="#fff" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${race.toUpperCase()}</text></svg>`;

  // Ícones grandes dos equipamentos.
  const ICON = {
    laser: `<path d="M12 88 L30 70" stroke="#8a8f99" stroke-width="22"/><path d="M26 74 L58 42" stroke="#c9ced8" stroke-width="16"/><path d="M30 78 L62 46" stroke="#7b818d" stroke-width="5"/><path d="M36 64 L48 52" stroke="#2bff5a" stroke-width="6"/><path d="M58 42 L98 2" stroke="#0a7a22" stroke-width="12"/><path d="M58 42 L98 2" stroke="#8dffa0" stroke-width="5"/>`,
    torpedo: `<path d="M8 92 L34 66" stroke="#79808d" stroke-width="30"/><path d="M8 84 L28 64" stroke="#c9ced8" stroke-width="12"/><path d="M38 62 L58 42" stroke="#164a9c" stroke-width="22" opacity=".55"/><path d="M44 56 L70 30" stroke="#2f7dff" stroke-width="12" opacity=".6"/><circle cx="74" cy="26" r="16" fill="#1240c8"/><circle cx="74" cy="26" r="10" fill="#39b0ff"/><circle cx="74" cy="26" r="4.500" fill="#fff"/>`,
    triple: `<path d="M50 100 V66" stroke="#79808d" stroke-width="40"/><path d="M42 100 V70" stroke="#c9ced8" stroke-width="10"/>` + [[-34, 22, 40], [0, 50, 24], [34, 78, 40]].map(([a, x, y]) => `<path d="M50 66 L${x} ${y}" stroke="#2f7dff" stroke-width="9" opacity=".45"/><circle cx="${x}" cy="${y}" r="11" fill="#1240c8"/><circle cx="${x}" cy="${y}" r="6.500" fill="#39b0ff"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join(''),
    pulse: `<circle cx="50" cy="50" r="42" fill="none" stroke="#1d5f86" stroke-width="5"/><circle cx="50" cy="50" r="30" fill="none" stroke="#2f9fd0" stroke-width="4" stroke-dasharray="15 6"/><path d="M57 14 L33 54 H49 L42 86 L69 44 H52Z" fill="#c8f4ff" stroke="#0a1a24" stroke-width="3" stroke-linejoin="round"/>`,
    shield: `<path d="M50 8 L86 20 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V20Z" fill="#8a909b" stroke="#fff" stroke-width="4"/><path d="M50 20 L75 28 V48 C75 65 64 75 50 81Z" fill="#c9ced8"/><path d="M50 20 L25 28 V48 C25 65 36 75 50 81Z" fill="#5d636e"/>`,
    cloak: `<g fill="none" stroke="#e8e8e8" stroke-width="3" stroke-dasharray="7 5"><path d="M50 12 L60 42 L88 72 L60 70 L56 86 H44 L40 70 L12 72 L40 42Z"/></g><path d="M50 26 L55 44 L50 60 L45 44Z" fill="#777"/><path d="M8 30 H26 M74 24 H92 M10 48 H22 M80 44 H94" stroke="#666" stroke-width="4"/>`,
    boom: `<path d="M50 2 L58 30 L82 12 L70 38 L98 42 L72 54 L90 80 L62 68 L56 98 L45 70 L20 90 L30 61 L2 58 L28 45 L10 18 L40 31Z" fill="#ffb400"/><path d="M50 24 L55 41 L69 31 L61 46 L77 50 L61 56 L70 70 L55 62 L50 78 L45 62 L31 71 L38 56 L22 51 L38 45 L31 31 L45 41Z" fill="#fff3bf"/><circle cx="50" cy="50" r="8" fill="#d43a00"/>`,
    grenade: `<path d="M6 94 L36 64" stroke="#555b66" stroke-width="28"/><path d="M4 84 L28 60" stroke="#8a909b" stroke-width="9"/><path d="M24 90 L42 72" stroke="#ff9500" stroke-width="4"/><circle cx="66" cy="34" r="23" fill="#6b717c" stroke="#0d0f12" stroke-width="4"/><path d="M50 18 A23 23 0 0 1 82 50" fill="none" stroke="#a9aeb8" stroke-width="5"/><path d="M50.500 50 L82 18.500" stroke="#ff9500" stroke-width="8"/>`
  };
  const icon = (g, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" ${attrs}><rect width="100" height="100" fill="#2d3036"/>${ICON[g]}</svg>`;

  // Versões simplificadas para os botões que aparecem ao redor da nave.
  const GLYPH = {
    laser: `<path d="M16 84 L78 22" stroke-width="11"/><path d="M62 14 H86 V38" stroke-width="9" fill="none"/>`,
    torpedo: `<circle cx="50" cy="50" r="22" fill="#000"/><path d="M12 50 H22 M78 50 H88 M50 12 V22 M50 78 V88" stroke-width="8"/>`,
    triple: `<circle cx="24" cy="38" r="13" fill="#000"/><circle cx="50" cy="24" r="13" fill="#000"/><circle cx="76" cy="38" r="13" fill="#000"/><path d="M50 88 L30 56 M50 88 V44 M50 88 L70 56" stroke-width="6"/>`,
    pulse: `<path d="M58 10 L28 56 H48 L40 90 L74 42 H53Z" fill="#000"/>`,
    shield: `<path d="M50 12 L82 24 V50 C82 70 68 82 50 90 C32 82 18 70 18 50 V24Z" fill="none" stroke-width="10"/>`,
    cloak: `<circle cx="50" cy="50" r="33" fill="none" stroke-width="9" stroke-dasharray="17 9"/>`,
    boom: `<path d="M50 6 L59 34 L86 18 L69 45 L96 54 L67 60 L76 90 L52 70 L30 92 L35 62 L5 58 L31 45 L16 18 L42 34Z" fill="#000"/>`,
    grenade: `<circle cx="50" cy="50" r="32" fill="none" stroke-width="9"/><path d="M28 72 L72 28" stroke-width="10"/>`,
    none: `<path d="M20 50 H80" stroke-width="13"/>`
  };
  const glyph = (g, color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="96" height="96"><rect width="100" height="100" fill="${color}"/><g stroke="#000" fill="none">${GLYPH[g]}</g></svg>`;

  const cache = {};
  const image = (key, svg) => {
    if (!cache[key]) { cache[key] = new Image(); cache[key].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg()); }
    return cache[key];
  };
  return { PAL, ship, emblem, icon, glyph,
    shipImage: (cls, race) => image(cls + race, () => ship(cls, race)),
    glyphImage: (g, color) => image(g + color, () => glyph(g, color)) };
})();
