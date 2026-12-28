/* Atualizações do jogo, da mais nova para a mais antiga. Para anunciar uma versão, acrescente um item no começo.
   Tipos: novo, melhor (melhoria) e certo (correção). */
const News = [
  { v: '2.5', title: 'Defesa e ataque', list: [
    ['novo', 'Quem luta no próprio planeta defende. Quem luta no planeta do adversário ataca.'],
    ['novo', 'Animação no fim da batalha: o planeta resiste ou é conquistado, nas cores do vencedor.'],
    ['novo', 'Som dos cometas e meteoros no menu e nas batalhas.'],
    ['novo', 'Esta tela de atualizações.'] ] },
  { v: '2.4', title: 'Menu espacial', list: [
    ['novo', 'Menu principal animado, com um planeta diferente a cada visita.'],
    ['novo', 'Botão para pular a abertura, e entrada direta para quem já viu.'],
    ['melhor', 'Todas as telas trocaram o cinza por um visual espacial.'] ] },
  { v: '2.3', title: 'A história', list: [
    ['novo', 'História da guerra entre Thalur, Kharg, Sylvar e Ignath.'],
    ['melhor', 'Música começa em 50% e efeitos em 100%.'] ] },
  { v: '2.2', title: 'Sala e treino', list: [
    ['novo', 'A sala mostra quem está em batalha e não deixa enviar convite.'],
    ['melhor', 'No treino, basta dar a direção do laser.'],
    ['certo', 'O treino não trava mais ao escolher a arma.'] ] },
  { v: '2.1', title: 'Aprenda a jogar', list: [
    ['novo', 'Menu "como jogar", com passos animados e resumo das naves e armas.'],
    ['novo', 'Treino guiado contra um robô.'],
    ['novo', 'Cenários animados nas batalhas, um para cada planeta.'],
    ['melhor', '"Tutorial" passou a se chamar "planetas, naves e armas".'] ] },
  { v: '2.0', title: 'Cosmarium', list: [
    ['novo', 'O jogo ganhou o nome Cosmarium.'],
    ['novo', 'Robôs nos níveis fácil, médio e difícil.'],
    ['novo', 'Volume separado para música e efeitos.'],
    ['melhor', 'Novo painel de batalha, com o botão "Finalizar jogada".'],
    ['melhor', 'Ícones iguais na escolha e na batalha, e símbolo de proibido para não usar nada.'] ] },
  { v: '1.3', title: 'Jogo pela internet', list: [ ['certo', 'Quem aceita o desafio também consegue comandar a frota.'] ] },
  { v: '1.2', title: 'Som na abertura', list: [ ['certo', 'A música começa junto com a abertura.'] ] },
  { v: '1.1', title: 'Primeiras melhorias', list: [
    ['novo', 'Abertura "Desenvolvido por: BMM".'],
    ['novo', 'Música tranquila até a escolha das naves e botão de som sempre visível.'],
    ['novo', 'Naves que colidem perdem escudo.'],
    ['melhor', 'A mira funciona para qualquer lado.'] ] },
  { v: '1.0', title: 'Primeira versão', list: [ ['novo', 'Batalhas de naves por turnos em rede, com quatro planetas, cinco naves e oito equipamentos.'] ] }
];
