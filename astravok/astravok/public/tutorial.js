/* Páginas do tutorial. Os números vêm de rules.js, então nunca ficam desatualizados. */
const Tutorial = (() => {
  const planet = (race, title, ps) => ({ title: 'Planeta ' + title, art: () => Art.emblem(race), ps });
  const ship = (cls, title, text) => ({
    title, ps: [text],
    art: () => '<div class="four">' + ['thalur', 'sylvar', 'ignath', 'kharg'].map(r => Art.ship(cls, r)).join('') + '</div>',
    data: () => { const s = Rules.SHIPS[cls]; return [['Velocidade', s.speed], ['Escudo', s.hp], ['Armas', 'Suporte para 2 armas'], ['Peso', s.weight.toLocaleString('pt-BR') + ' kg'], ['Tripulantes', s.crew]]; }
  });
  const gear = (g, ps, data) => ({ title: Rules.GEAR[g].name, ps, data: () => data || [], art: () => Art.icon(g, 'class="small"') });
  const dmg = (g, x = '') => ['Dano efetivo', Rules.GEAR[g].dmg + x];
  const fig = body => () => `<svg viewBox="0 0 200 200"><g fill="none" stroke="#2f7bff" stroke-width="1.500">${body}</g></svg>`;

  return [
    planet('thalur', 'Thalur', ['Um mundo de mar sem fim. Quem nasce em Thalur aprende a navegar antes de andar, e suas cidades sobem e descem com as marés.',
      'Foram os thalurianos que trocaram velas por motores e abriram as primeiras rotas entre as estrelas. Preferem conversar, mas nunca abandonam um aliado no meio do combate.']),
    planet('kharg', 'Kharg', ['Rocha, vento e trovão. Em Kharg nada cresce fácil, e por isso ninguém ali desiste fácil.',
      'Os khargos forjam suas naves nas mesmas minas onde treinam seus pilotos. Para eles, cada cicatriz no casco é uma medalha, e recuar é só um jeito de pegar impulso.']),
    planet('sylvar', 'Sylvar', ['Florestas cobrem Sylvar de um polo ao outro. Há comida, água e sombra para todos, menos energia: a copa das árvores esconde a luz do sol.',
      'É por isso que os sylvaros disputam cada carga de cosmarium, o cristal que move as naves. São pacientes, silenciosos e atacam em bando.']),
    planet('ignath', 'Ignath', ['Ignath é uma brasa que gira. Seus habitantes são feitos de plasma e vivem em anéis de fogo ao redor do planeta.',
      'Ninguém entende bem o que eles querem com o cosmarium. Quem perguntou recebeu como resposta uma granada.']),
    ship('interceptor', 'Interceptadores', 'As naves mais rápidas do jogo. Cruzam quase meio mapa em uma rodada, ótimas para perseguir, cercar ou escapar. O casco leve não aguenta muita pancada.'),
    ship('fighter', 'Caças Estelares', 'Feitos para brigar de perto. Perdem pouco em velocidade para os Interceptadores e resistem a um tiro a mais.'),
    ship('frigate', 'Fragatas', 'Antigos cargueiros adaptados para a guerra. São o meio-termo da frota: boa blindagem sem perder a mobilidade.'),
    ship('cruiser', 'Cruzadores', 'Pesados e teimosos. Avançam devagar, seguram a linha de frente e cobrem as naves menores.'),
    ship('destroyer', 'Destróieres', 'Fortalezas voadoras. Quase não saem do lugar, mas derrubar uma delas exige a frota inteira.'),
    gear('laser', ['Um feixe quase instantâneo que atravessa o mapa inteiro. O dano é modesto, mas é difícil errar: mire onde o inimigo está agora.'], [dmg('laser')]),
    gear('torpedo', ['Bate três vezes mais forte que o laser, só que viaja devagar. Como todos se movem ao mesmo tempo, mire onde o inimigo vai estar, e não onde ele está.', 'Se não acertar ninguém, segue em linha reta até sair do mapa.'], [dmg('torpedo')]),
    gear('triple', ['Dispara três torpedos menores em leque. Cada um causa menos dano, mas cobrem uma área maior. Ótimo contra naves agrupadas.'], [dmg('triple', ' por torpedo')]),
    gear('pulse', ['Uma descarga elétrica ao redor da sua nave, liberada quando ela chega ao destino. Só afeta inimigos.', 'As naves atingidas ficam com metade do alcance de movimento na rodada seguinte.'], [dmg('pulse'), ['Recarga', '1 rodada']]),
    gear('shield', ['Envolve a nave em um campo de energia que corta pela metade todo o dano recebido durante a rodada.'], [['Redução', '50%'], ['Duração', '1 rodada'], ['Recarga', '1 rodada']]),
    gear('cloak', ['A nave some da tela do adversário assim que a rodada começa e só reaparece quando a seguinte for executada. Ele precisa planejar sem saber onde ela parou.', 'Invisível não é invencível: tiros que passarem por ela ainda causam dano.'], [['Duração', '1 rodada'], ['Recarga', '1 rodada']]),
    gear('boom', ['A nave vai até o destino e explode, atingindo tudo em volta, inclusive suas outras naves. Um Interceptador assim faz um grande estrago em um Destróier.', 'Se for abatida antes de chegar, a carga não detona.'], [dmg('boom'), ['Preço', 'a própria nave']]),
    gear('grenade', ['Explode no ponto marcado, ou antes, se encostar em uma nave inimiga. A explosão atinge todos na área, amigos e inimigos, então cuidado com a distância.'], [dmg('grenade')]),
    { title: 'Movimentação', art: fig('<circle cx="62" cy="96" r="22"/><circle cx="62" cy="96" r="8"/><path d="M62 96 L170 200"/>'),
      ps: ['Clique em uma das suas naves. O círculo colorido mostra até onde ela alcança: quanto mais veloz, maior o círculo.', 'Clique no destino, marcado com o cursor da figura. Para ficar parado, clique na própria nave.'] },
    { title: 'Tiro', art: fig('<circle cx="62" cy="96" r="15"/><path d="M62 66 V88 M62 104 V126 M32 96 H54 M70 96 H92 M62 96 L170 200"/>'),
      ps: ['Escolhido o destino, aparecem os botões dos dois equipamentos. O botão com o sinal vermelho de proibido é para não usar nada.', 'Se a arma precisar de alvo, clique onde quer atirar. A nave atira para qualquer lado, mesmo para trás. O círculo colorido acompanha a sua mira.', 'Os tiros saem no começo da rodada, da posição atual da nave.'] },
    { title: 'Colisão', art: fig('<path d="M20 160 L92 104 M180 160 L108 104"/><circle cx="20" cy="160" r="8"/><circle cx="180" cy="160" r="8"/><path d="M100 50 L108 82 L136 66 L120 94 L150 104 L118 110 L100 140 L82 110 L50 104 L80 94 L64 66 L92 82Z"/>'),
      ps: ['Naves que se chocam no caminho perdem escudo, sejam inimigas ou do mesmo time. O gerador de escudo também reduz esse dano pela metade.', 'Cada par de naves só se machuca uma vez por rodada. Se as rotas das suas próprias naves forem se cruzar na mesma hora, um triângulo amarelo avisa antes de você finalizar a jogada.'],
      data: () => [['Dano', Rules.CRASH_DAMAGE + ' em cada nave']] },
    { title: 'Rodadas', art: fig('<circle cx="100" cy="100" r="70"/><path d="M100 48 V100 L136 122"/><path d="M100 30 V40 M100 160 V170 M30 100 H40 M160 100 H170"/>'),
      ps: ['Os dois jogadores dão as ordens ao mesmo tempo, em segredo. Cada um tem 1 minuto e 20 segundos.', 'Quando todas as suas naves tiverem ordem, clique em Finalizar jogada. Quando os dois finalizam, ou o tempo acaba, todas as naves agem juntas.', 'Vence quem destruir a frota inimiga. Se isso não acontecer em 10 rodadas, ganha quem tiver mais naves; se houver empate, quem somar mais escudo.'] }
  ];
})();
