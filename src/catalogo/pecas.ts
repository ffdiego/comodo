import { RODAPE, coluna, nicho } from '../modelo/marcenaria';
import type { Item } from '../modelo/tipos';

/** Módulo a que a peça pertence. */
export type ModuloPeca = 'moveis' | 'luz' | 'eletrica' | 'fixo' | 'figura';
/** Ponto elétrico que um aparelho pede. */
export interface PedidoTomada {
  /** ampères da tomada */
  a: number;
  va: number;
  /** altura do piso */
  z: number;
  /** precisa de circuito só dele */
  ex?: number;
}
export interface TipoPeca {
  mod: ModuloPeca;
  /** classe, usada para agrupar o catálogo */
  cl: string;
  n: string;
  w: number;
  d: number;
  h: number;
  c: number | string;
  z: number;
  /**
   * Sinais: p plano, c cadeira, m mesa, s apoia em cima de outro móvel, w preso na parede,
   * g pode ficar na frente da janela, x não ocupa o piso,
   * r rasa: outra peça pode ficar em cima dela, e estica: a largura muda pelas pontas, na planta
   */
  f: string;
  tom?: PedidoTomada;
  /** valores iniciais do item */
  o?: Partial<Item>;
  /** ampères do ponto elétrico */
  a?: number;
  /** quantas tomadas o ponto tem */
  q?: number;
  /** parte do calor do sol que passa por ela fechada na frente do vidro, de 0 a 1 */
  sol?: number;
  /** letra do símbolo na planta */
  sm?: string;
}
type Linha = [string, string, number, number, number, number | string, Partial<TipoPeca>?];

export const CLASSES = [
  'Sala',
  'Cozinha',
  'Quarto',
  'Banheiro',
  'Escritório',
  'Computador',
  'Retrogamer',
  'Música',
  'Cinema',
  'Coleções',
  'Área de serviço',
  'Varanda',
  'Decoração',
  'Marcenaria',
  'Pedra e vidro',
];

/** Catálogo completo, por tipo. */
export const T: Record<string, TipoPeca> = Object.create(null);
/** Cada linha: tipo, nome, largura, profundidade, altura, cor e o que foge do padrão. */
const add = (mod: ModuloPeca, cl: string, lista: Linha[]) => {
  for (const [k, n, w, d, h, c, o] of lista) T[k] = { mod, cl, n, w, d, h, c, z: 0, f: '', ...o };
};

add('moveis', 'Sala', [
  ['sofa', 'Sofá 2 lugares', 180, 90, 78, 4],
  ['sofa3', 'Sofá 3 lugares', 220, 95, 78, 4],
  ['sofal', 'Sofá com chaise', 240, 155, 78, 11],
  ['sofabed', 'Sofá-cama', 190, 90, 78, 4],
  ['arm', 'Poltrona', 75, 80, 78, 6],
  ['rack', 'Rack com TV', 140, 40, 48, 1, { tom: { a: 10, va: 300, z: 30 } }],
  ['tvp', 'TV na parede', 124, 8, 71, 12, { z: 95, f: 'w', tom: { a: 10, va: 200, z: 120 } }],
  ['sbar', 'Soundbar', 95, 10, 6.5, 12, { f: 's', tom: { a: 10, va: 100, z: 30 } }],
  ['subw', 'Subwoofer da soundbar', 22, 38, 40, 12, { tom: { a: 10, va: 100, z: 30 } }],
  ['rackb', 'Rack sem TV', 160, 40, 48, 1],
  ['coffee', 'Mesa de centro', 70, 50, 38, 1],
  ['side', 'Mesa lateral', 40, 40, 50, 1],
  ['shelf', 'Estante', 80, 30, 190, 1],
  ['escd', 'Estante escada', 60, 36, 175, 8],
  ['sapa', 'Sapateira aberta', 70, 28, 48, 8],
  ['buffet', 'Aparador', 120, 38, 80, 8],
  ['shoe', 'Sapateira rasa', 75, 17, 95, 0],
  ['table', 'Mesa de jantar', 90, 70, 76, 1, { f: 'm' }],
  ['table4', 'Mesa de jantar 4 lugares', 120, 80, 76, 1, { f: 'm' }],
  ['round', 'Mesa redonda', 60, 60, 76, 1, { f: 'm' }],
  ['chair', 'Cadeira', 44, 46, 86, 6, { f: 'c' }],
  ['rackp', 'Rack pé palito', 140, 40, 50, 8],
  ['armp', 'Poltrona de madeira', 70, 76, 80, 3],
  ['chest', 'Sofá chesterfield', 180, 88, 74, '#5a2f22'],
  ['chesp', 'Poltrona chesterfield', 86, 82, 74, '#5a2f22'],
  ['sofap', 'Sofá de paletes', 180, 82, 70, 2],
  ['cabi', 'Cabideiro de pé', 44, 44, 175, 8],
  ['puff', 'Pufe', 50, 50, 40, 6],
  ['boot', 'Banco alto de vagão', 100, 52, 112, '#7a2130', { f: 'c' }],
  ['almo', 'Almofadão', 55, 55, 16, 3, { f: 's' }],
]);
add('moveis', 'Cozinha', [
  ['fridge', 'Geladeira', 62, 70, 175, 0, { tom: { a: 10, va: 500, z: 110 } }],
  ['stove', 'Fogão 4 bocas', 50, 60, 90, 0, { tom: { a: 10, va: 100, z: 110 } }],
  ['cook', 'Cooktop 4 bocas', 56, 48, 5, 12, { f: 'rs', tom: { a: 10, va: 100, z: 110 } }],
  ['cuba', 'Cuba com torneira', 48, 40, 26, 11, { f: 'rs' }],
  ['coifa', 'Coifa', 60, 48, 70, 11, { z: 165, f: 'w', tom: { a: 10, va: 250, z: 220 } }],
  ['cab', 'Armário com bancada', 60, 55, 90, 1],
  ['cabh', 'Armário aéreo', 80, 35, 70, 1, { z: 145, f: 'w' }],
  ['torre', 'Torre quente', 60, 60, 210, 2, { tom: { a: 20, va: 3000, z: 110, ex: 1 } }],
  ['micro', 'Micro-ondas', 46, 36, 28, 12, { f: 's', tom: { a: 20, va: 1500, z: 110, ex: 1 } }],
  ['airf', 'Air fryer', 30, 34, 32, 12, { f: 's', tom: { a: 20, va: 1500, z: 110, ex: 1 } }],
  ['espr', 'Máquina de espresso', 28, 32, 34, 11, { f: 's', tom: { a: 20, va: 1400, z: 110, ex: 1 } }],
  ['moed', 'Moedor de café', 14, 22, 36, 12, { f: 's', tom: { a: 10, va: 150, z: 110 } }],
  ['xica', 'Xícaras e pote de grãos', 32, 18, 14, 0, { f: 's' }],
  ['lavl', 'Lava-louças', 60, 60, 85, 11, { tom: { a: 20, va: 1800, z: 60, ex: 1 } }],
  ['stool', 'Banqueta', 36, 36, 68, 12, { f: 'c' }],
  ['carr', 'Carrinho', 60, 38, 82, 8],
  ['barm', 'Mesa dobrável de parede', 80, 32, 104, 8, { f: 'wm' }],
  ['prat', 'Prateleira', 80, 22, 4, 8, { z: 150, f: 'we' }],
]);
add('moveis', 'Quarto', [
  ['bed', 'Cama de casal', 138, 188, 100, 5],
  ['queen', 'Cama queen', 158, 198, 100, 5],
  ['single', 'Cama de solteiro', 88, 188, 100, 5],
  ['cbai', 'Cama baixa de madeira', 146, 198, 80, 1],
  ['palet', 'Cama de paletes', 142, 194, 66, 4],
  ['night', 'Mesa de cabeceira', 40, 40, 52, 1, { tom: { a: 10, va: 100, z: 60 } }],
  ['ward', 'Guarda-roupa', 200, 60, 225, 1],
  ['arara', 'Arara de roupas', 100, 42, 165, 8],
  ['dress', 'Cômoda', 100, 45, 85, 1],
  ['crib', 'Berço', 70, 130, 90, 0],
  ['pent', 'Penteadeira', 90, 42, 140, 1],
]);
add('moveis', 'Banheiro', [
  ['gab', 'Gabinete suspenso', 55, 38, 45, 8, { z: 33, f: 'w' }],
  ['esp', 'Espelho', 60, 3, 80, 11, { z: 110, f: 'w' }],
  ['espa', 'Armário com espelho', 60, 14, 70, 0, { z: 115, f: 'w' }],
  ['toa', 'Toalheiro', 60, 10, 45, 6, { z: 95, f: 'w' }],
  ['lix', 'Lixeira', 22, 22, 30, 11],
  ['cesto', 'Cesto de roupa', 38, 32, 58, 3],
]);
add('moveis', 'Escritório', [
  ['desk', 'Escrivaninha', 140, 60, 75, 1, { f: 'm', tom: { a: 10, va: 400, z: 30 } }],
  ['deskv', 'Mesa sem computador', 120, 60, 75, 1, { f: 'm' }],
  ['cava', 'Mesa de cavaletes', 130, 60, 74, 1, { f: 'm' }],
  ['pran', 'Prancheta de desenho', 100, 70, 112, 1],
  ['aco', 'Estante de aço', 92, 30, 180, 11],
  ['mapot', 'Mapoteca', 100, 60, 80, 8],
  ['bibl', 'Estante cheia de livros', 120, 30, 220, 8],
  ['lous', 'Lousa', 120, 4, 80, 8, { z: 110, f: 'w' }],
  ['office', 'Cadeira de escritório', 58, 58, 104, 2, { f: 'c' }],
  ['officeh', 'Cadeira com encosto de cabeça', 66, 66, 126, 12, { f: 'c' }],
  ['metal', 'Estante de ferro e madeira', 120, 35, 190, 8],
  ['pegb', 'Painel de ferramentas', 90, 8, 60, 2, { z: 125, f: 'w' }],
  ['gav', 'Gaveteiro', 40, 50, 62, 2],
  ['impr', 'Impressora', 42, 34, 20, 12, { f: 's', tom: { a: 10, va: 200, z: 30 } }],
]);
add('moveis', 'Computador', [
  ['gabg', 'Gabinete grande', 24, 52, 52, 12, { f: 'cs', tom: { a: 10, va: 600, z: 30 } }],
  ['mon24', 'Monitor 24 pol.', 54, 20, 42, 12, { f: 's', tom: { a: 10, va: 50, z: 30 } }],
  ['mon242', 'Dois monitores 24 pol. com suporte', 109, 24, 46, 12, { f: 's', tom: { a: 10, va: 100, z: 30 } }],
  ['tecl', 'Teclado', 44, 14, 3, 12, { f: 's' }],
  ['mouse', 'Mouse com mousepad grande', 90, 40, 4, 2, { f: 'rs' }],
  ['rote', 'Roteador', 24, 16, 18, 12, { f: 's', tom: { a: 10, va: 30, z: 30 } }],
  ['tecm', 'Teclado mecânico colorido', 36, 13, 4, '#2f7f86', { f: 's' }],
  ['tecp', 'Teclados na parede', 44, 14, 88, 12, { z: 105, f: 'w' }],
  ['swit', 'Potes de switches', 40, 10, 13, 11, { f: 's' }],
  ['escp', 'Pufe tecla Esc', 48, 48, 42, '#d23b2c'],
  ['bent', 'Bancada de testes aberta', 40, 32, 44, 11, { f: 's', tom: { a: 10, va: 600, z: 30 } }],
  ['rckh', 'Rack de servidores', 56, 60, 120, 12, { tom: { a: 10, va: 800, z: 30 } }],
  ['osci', 'Osciloscópio', 36, 15, 21, 3, { f: 's', tom: { a: 10, va: 50, z: 30 } }],
  ['sold', 'Estação de solda', 26, 16, 17, '#24476b', { f: 's', tom: { a: 10, va: 80, z: 30 } }],
  ['minipc', 'Mini PC', 13, 13, 5, 11, { f: 's', tom: { a: 10, va: 90, z: 30 } }],
]);
add('moveis', 'Retrogamer', [
  ['flip', 'Fliperama', 58, 72, 168, 2, { tom: { a: 10, va: 150, z: 30 } }],
  ['flipm', 'Fliperama de mesa', 44, 42, 56, 2, { f: 's', tom: { a: 10, va: 80, z: 30 } }],
  ['crt', 'TV de tubo', 50, 44, 42, 2, { f: 's', tom: { a: 10, va: 100, z: 30 } }],
  ['vgame', 'Videogame antigo', 34, 24, 9, 11, { f: 's', tom: { a: 10, va: 30, z: 30 } }],
  ['cart', 'Cartuchos', 28, 10, 12, 11, { f: 's' }],
]);
add('moveis', 'Música', [
  ['guit', 'Guitarra no suporte de chão', 40, 34, 112, '#a3201f'],
  ['guitp', 'Guitarra na parede', 40, 11, 100, 12, { z: 100, f: 'w' }],
  ['amp', 'Amplificador de guitarra', 52, 27, 48, 12, { tom: { a: 10, va: 150, z: 30 } }],
  ['vitr', 'Toca-discos', 44, 36, 14, 8, { f: 's', tom: { a: 10, va: 30, z: 30 } }],
  ['caix', 'Caixa de som de torre', 34, 36, 110, 8, { tom: { a: 10, va: 100, z: 30 } }],
  ['lps', 'Caixote de discos', 36, 34, 36, 1, { f: 's' }],
]);
add('moveis', 'Cinema', [
  ['telap', 'Tela de projeção', 180, 10, 122, 12, { z: 95, f: 'w' }],
  ['projt', 'Projetor', 28, 24, 11, 0, { f: 's', tom: { a: 10, va: 250, z: 110 } }],
  ['cine', 'Poltrona de cinema', 66, 72, 102, '#8e2430'],
  ['film', 'Filmes', 40, 14, 18, 12, { f: 's' }],
  ['claq', 'Claquete', 26, 6, 24, 12, { f: 's' }],
  ['pipo', 'Pipoqueira', 28, 28, 44, '#b3261e', { f: 's', tom: { a: 20, va: 1200, z: 110 } }],
]);
add('moveis', 'Coleções', [
  ['satl', 'Satélite no pedestal', 44, 24, 48, 11, { f: 's' }],
  ['samo', 'Samovar', 28, 28, 46, '#c9a24b', { f: 's' }],
  ['matr', 'Matrioscas', 44, 16, 24, 6, { f: 's' }],
  ['radi', 'Rádio de válvulas', 46, 22, 30, 8, { f: 's' }],
  ['capa', 'Capacete de obra', 22, 28, 15, 9, { f: 's' }],
  ['pont', 'Maquete de ponte', 76, 18, 24, '#b3261e', { f: 's' }],
  ['engr', 'Relógio de engrenagens', 56, 6, 56, 11, { z: 130, f: 'w' }],
  ['glob', 'Globo de chão', 48, 48, 96, 8],
  ['globm', 'Globo de mesa', 26, 26, 36, 8, { f: 's' }],
  ['tubo', 'Cesto de mapas', 30, 30, 78, 10],
  ['lune', 'Luneta no tripé', 60, 60, 140, '#5a2f22'],
  ['garr', 'Bandeja com decantador', 36, 22, 26, '#c9a24b', { f: 's' }],
  ['bust', 'Busto', 26, 20, 46, 0, { f: 's' }],
  ['pilh', 'Pilha de livros', 30, 24, 40, 10, { f: 's' }],
  ['xadr', 'Tabuleiro de xadrez', 38, 38, 10, 8, { f: 's' }],
  ['maqu', 'Máquina de escrever', 34, 34, 18, '#3e5548', { f: 's' }],
  ['skat', 'Skate', 80, 21, 13, 6],
  ['skap', 'Shapes na parede', 72, 6, 82, '#d23b2c', { z: 110, f: 'w' }],
  ['ramp', 'Mini rampa', 120, 80, 42, 1],
  ['boom', 'Som portátil antigo', 56, 18, 34, 2, { f: 's' }],
  ['bone', 'Bonecos de heróis', 50, 14, 30, 6, { f: 's' }],
  ['gibi', 'Caixa de gibis', 40, 22, 28, 0, { f: 's' }],
  ['caph', 'Capa e máscara na parede', 60, 10, 96, '#d62f2a', { z: 95, f: 'w' }],
]);
add('moveis', 'Área de serviço', [
  ['wash', 'Máquina de lavar', 60, 64, 88, 0, { tom: { a: 10, va: 1000, z: 110 } }],
  ['lava2', 'Lava e seca', 60, 60, 85, 11, { tom: { a: 20, va: 2200, z: 110, ex: 1 } }],
  ['cabs', 'Armário alto', 50, 45, 200, 0],
  ['varal', 'Varal de teto', 120, 55, 12, 0, { z: 205, f: 'x' }],
  ['tabua', 'Tábua de passar', 120, 35, 88, 5],
  ['robo', 'Robô aspirador', 35, 45, 10, 0, { f: 'c', tom: { a: 10, va: 60, z: 30 } }],
  ['roboe', 'Robô com base que esvazia', 35, 50, 52, 12, { f: 'c', tom: { a: 10, va: 1000, z: 30 } }],
]);
add('moveis', 'Varanda', [
  ['lounge', 'Cadeira de varanda', 65, 70, 78, 10, { f: 'c' }],
  ['bench', 'Banco de madeira', 110, 38, 45, 10],
  ['rede', 'Rede', 210, 70, 130, 3, { z: 30 }],
  ['bici', 'Bicicleta na parede', 165, 34, 100, '#a3201f', { z: 95, f: 'w' }],
  ['hort', 'Horta vertical', 80, 18, 120, 8, { z: 60, f: 'w' }],
  ['vaso', 'Vaso alto com planta', 42, 42, 150, 7],
]);
add('moveis', 'Decoração', [
  ['rug', 'Tapete', 200, 140, 2, 3, { f: 'p' }],
  ['rugr', 'Tapete redondo', 160, 160, 2, 3, { f: 'p' }],
  ['ripa', 'Painel ripado', 160, 4, 250, 1, { f: 'wer' }],
  ['jibo', 'Planta pendente', 34, 34, 120, 7, { z: 130, f: 'x' }],
  ['plant', 'Planta', 35, 35, 110, 7],
  ['quadro', 'Quadro', 70, 3, 50, 12, { z: 130, f: 'w' }],
  ['qcunha', 'Quadro Cunha vermelha', 80, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'cunha-vermelha' } }],
  ['qenergia', 'Quadro Energia', 60, 3, 90, 12, { z: 110, f: 'w', o: { arte: 'energia' } }],
  ['qtrabalho', 'Quadro Trabalho', 45, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'trabalho' } }],
  ['qcosmos', 'Quadro Cosmos', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'cosmos' } }],
  ['qtrem', 'Quadro Avante', 120, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'trem' } }],
  ['qformas', 'Quadro Formas', 40, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'formas' } }],
  ['qnave', 'Quadro Nave', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'nave' } }],
  ['qcodigo', 'Quadro Olá, mundo', 60, 3, 40, 12, { z: 135, f: 'w', o: { arte: 'codigo' } }],
  ['qcafe', 'Quadro Espresso', 45, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'cafe' } }],
  ['qatomo', 'Quadro Átomo', 60, 3, 80, 12, { z: 115, f: 'w', o: { arte: 'atomo' } }],
  ['qarcos', 'Quadro Arcos', 60, 3, 80, 1, { z: 115, f: 'w', o: { arte: 'arcos' } }],
  ['qfolha', 'Quadro Folhagem', 60, 3, 80, 1, { z: 115, f: 'w', o: { arte: 'folhagem' } }],
  ['qvolunt', 'Cartaz Você já se alistou?', 60, 3, 89, 12, { z: 110, f: 'w', o: { arte: 'voluntario' } }],
  ['qesqui', 'Cartaz Salto de esqui', 90, 3, 63, 12, { z: 125, f: 'w', o: { arte: 'esqui' } }],
  ['qmaio', 'Cartaz 1º de Maio', 45, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'primeiro-de-maio' } }],
  ['qunivos', 'Cartaz Proletários, uni-vos', 120, 3, 76, 12, { z: 115, f: 'w', o: { arte: 'uni-vos' } }],
  ['qmosh', 'Cartaz Noite do thrash', 60, 3, 80, 12, { z: 115, f: 'w', o: { arte: 'thrash' } }],
  ['qonze', 'Cartaz Volume 11', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'volume' } }],
  ['qriff', 'Cartaz Riff', 45, 3, 60, 12, { z: 125, f: 'w', o: { arte: 'riff' } }],
  ['qbug', 'Cartaz O ataque do bug gigante', 60, 3, 90, 12, { z: 110, f: 'w', o: { arte: 'bug' } }],
  ['qmeia', 'Cartaz Sessão da meia-noite', 60, 3, 90, 12, { z: 110, f: 'w', o: { arte: 'meia-noite' } }],
  ['qrolo', 'Quadro Rolo de filme', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'rolo' } }],
  ['qmapa', 'Quadro Mapa-múndi', 125, 3, 80, 1, { z: 115, f: 'w', o: { arte: 'mapa' } }],
  ['qrelevo', 'Quadro Relevo', 60, 3, 80, 1, { z: 115, f: 'w', o: { arte: 'relevo' } }],
  ['qrosa', 'Quadro Rosa dos ventos', 55, 3, 55, 1, { z: 128, f: 'w', o: { arte: 'rosa' } }],
  ['qprojeto', 'Quadro Projeto técnico', 90, 3, 60, 12, { z: 120, f: 'w', o: { arte: 'projeto' } }],
  ['qplaca', 'Quadro Placa-mãe', 60, 3, 80, 12, { z: 115, f: 'w', o: { arte: 'placa' } }],
  ['qesc', 'Quadro Esc', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'esc' } }],
  ['qheroi', 'Cartaz Capitão Cafeína', 60, 3, 84, 12, { z: 112, f: 'w', o: { arte: 'heroi' } }],
  ['qpoc', 'Quadro Poc!', 50, 3, 50, 12, { z: 130, f: 'w', o: { arte: 'poc' } }],
  ['qasfalto', 'Cartaz Asfalto', 60, 3, 80, 12, { z: 115, f: 'w', o: { arte: 'asfalto' } }],
  ['qcavalheiro', 'Quadro Cavalheiro', 45, 3, 60, '#c9a24b', { z: 125, f: 'w', o: { arte: 'cavalheiro' } }],
  ['cort', 'Cortina', 160, 12, 235, 3, { z: 5, f: 'gxe', sol: 0.65 }],
  ['cortb', 'Cortina blackout', 160, 12, 235, 11, { z: 5, f: 'gxe', sol: 0.4 }],
  ['rolo', 'Persiana rolô', 130, 6, 125, 0, { z: 100, f: 'gxe', sol: 0.55 }],
  ['espc', 'Espelho de corpo', 50, 4, 160, 12, { z: 20, f: 'w' }],
  [
    'ar',
    'Ar-condicionado split',
    80,
    22,
    29,
    0,
    { z: 205, f: 'w', tom: { a: 20, va: 1100, z: 220, ex: 1 }, o: { btu: 9000 } },
  ],
  ['box', 'Outro móvel', 80, 50, 70, 3],
]);
// armários sob medida: `arm` são as divisões, que a pessoa muda nas propriedades
const porta = (a: number) => nicho('porta', a);
const vazado = (a: number) => nicho('vazado', a);
add('moveis', 'Marcenaria', [
  ['mbal', 'Balcão sob medida', 180, 57, 87, 2, { f: 'e', o: { arm: [coluna(1), coluna(1), coluna(1)] } }],
  [
    'maer',
    'Aéreo sob medida',
    160,
    35,
    65,
    8,
    { z: 150, f: 'we', o: { arm: [coluna(60), coluna(40, vazado(1), vazado(1)), coluna(60)] } },
  ],
  [
    'mrou',
    'Guarda-roupa sob medida',
    200,
    60,
    240,
    8,
    { f: 'e', o: { arm: [coluna(1, porta(50), porta(182)), coluna(1, porta(50), porta(182))] } },
  ],
  [
    'mest',
    'Estante sob medida',
    160,
    35,
    220,
    8,
    {
      f: 'e',
      o: {
        arm: [
          coluna(1, vazado(1), vazado(1), vazado(1), vazado(1), porta(1.6)),
          coluna(1, vazado(1.3), vazado(1.3), vazado(1.4), porta(1.6)),
        ],
      },
    },
  ],
]);
add('moveis', 'Pedra e vidro', [
  ['pedra', 'Bancada de pedra', 180, 60, 3, 12, { z: 87, f: 'e' }],
  ['tampo', 'Tampo de madeira', 120, 45, 3, 8, { z: 87, f: 'e' }],
  ['vdiv', 'Vidro divisório', 60, 1, 210, 12, { f: 'e' }],
  ['boxv', 'Box de vidro de correr', 120, 5, 190, 12, { f: 'e' }],
]);
// iluminação: lm (lúmens), k (temperatura de cor), pw (watts)
add('luz', 'Trilhos e teto', [
  ['track', 'Trilho com spots', 200, 4, 25, 12, { z: 225, f: 'xe', o: { s: 4, lm: 1600, k: 2700, pw: 20 } }],
  ['pend', 'Pendente', 30, 30, 102, 12, { z: 148, f: 'x', o: { lm: 800, k: 2700, pw: 9 } }],
  ['plaf', 'Plafon', 36, 36, 9, 0, { z: 241, f: 'x', o: { lm: 1500, k: 3000, pw: 18 } }],
  ['spot', 'Spot de teto', 10, 10, 12, 12, { z: 238, f: 'x', o: { lm: 450, k: 2700, pw: 6 } }],
  ['cord', 'Varal de luzes', 190, 4, 8, 12, { z: 204, f: 'xe', o: { lm: 500, k: 2200, pw: 10 } }],
  ['globo', 'Pendente globo', 28, 28, 100, 9, { z: 150, f: 'x', o: { lm: 800, k: 2700, pw: 9 } }],
  ['papel', 'Pendente de papel', 48, 48, 90, 3, { z: 160, f: 'x', o: { lm: 1000, k: 2700, pw: 11 } }],
  ['palha', 'Pendente de palha', 42, 42, 90, 1, { z: 160, f: 'x', o: { lm: 800, k: 2700, pw: 9 } }],
  ['sput', 'Lustre de globos', 70, 70, 48, 9, { z: 202, f: 'x', o: { lm: 1500, k: 2700, pw: 18 } }],
]);
add('luz', 'Parede e fitas', [
  ['arand', 'Arandela', 14, 14, 24, 12, { z: 160, f: 'wx', o: { lm: 500, k: 2700, pw: 6 } }],
  ['led', 'Fita de LED', 130, 3, 3, 9, { z: 98, f: 'xe', o: { lm: 600, k: 2700, pw: 12 } }],
  ['ledb', 'Perfil de LED da bancada', 90, 3, 3, 0, { z: 143, f: 'xe', o: { lm: 900, k: 3000, pw: 12 } }],
  ['neon', 'Letreiro </>', 60, 4, 28, 6, { z: 150, f: 'wx', o: { lm: 200, k: 2700, pw: 10 } }],
  ['neonr', 'Letreiro de raio', 30, 4, 48, 9, { z: 145, f: 'wx', o: { lm: 200, k: 2700, pw: 10 } }],
  ['marq', 'Letreiro CINE', 70, 9, 30, 12, { z: 165, f: 'wx', o: { lm: 350, k: 2700, pw: 12 } }],
  ['estre', 'Estrela luminosa', 40, 4, 40, '#e0352b', { z: 145, f: 'wx', o: { lm: 250, k: 2700, pw: 10 } }],
  ['neonc', 'Letreiro de café', 36, 4, 33, 6, { z: 150, f: 'wx', o: { lm: 200, k: 2700, pw: 10 } }],
]);
add('luz', 'Piso e mesa', [
  ['stand', 'Luminária de piso', 30, 30, 158, 12, { o: { lm: 800, k: 2700, pw: 9 }, tom: { a: 10, va: 100, z: 30 } }],
  ['lamp', 'Abajur', 20, 20, 38, 12, { f: 'sx', o: { lm: 450, k: 2700, pw: 6 } }],
  [
    'refl',
    'Refletor de cinema no tripé',
    48,
    48,
    150,
    12,
    { o: { lm: 800, k: 2700, pw: 9 }, tom: { a: 10, va: 100, z: 30 } },
  ],
  ['arco', 'Luminária de arco', 120, 32, 195, 9, { o: { lm: 900, k: 2700, pw: 10 }, tom: { a: 10, va: 100, z: 30 } }],
]);
// elétrica: sm = símbolo na planta, va = potência prevista
add('eletrica', 'Tomadas', [
  ['to10', 'Tomada 10 A', 8, 3, 12, 0, { z: 30, f: 'w', o: { va: 100 }, a: 10, q: 1 }],
  ['to10d', 'Tomada dupla 10 A', 8, 3, 12, 0, { z: 30, f: 'w', o: { va: 200 }, a: 10, q: 2 }],
  ['to20', 'Tomada 20 A', 8, 3, 12, 6, { z: 110, f: 'w', o: { va: 600 }, a: 20, q: 1 }],
  ['tousb', 'Tomada com USB', 8, 3, 12, 0, { z: 60, f: 'w', o: { va: 100 }, a: 10, q: 1 }],
]);
add('eletrica', 'Interruptores', [
  ['int1', 'Interruptor', 8, 3, 12, 0, { z: 110, f: 'w', o: { cmd: [] }, sm: 'S' }],
  ['int2', 'Interruptor paralelo', 8, 3, 12, 0, { z: 110, f: 'w', o: { cmd: [] }, sm: 'S3' }],
  ['intt', 'Interruptor com tomada', 8, 3, 12, 0, { z: 110, f: 'w', o: { cmd: [], va: 100 }, a: 10, q: 1, sm: 'S' }],
  ['dim', 'Dimmer', 8, 3, 12, 0, { z: 110, f: 'w', o: { cmd: [] }, sm: 'D' }],
]);
add('eletrica', 'Outros pontos', [
  ['pchu', 'Ponto do chuveiro', 9, 3, 9, 6, { z: 215, f: 'w', o: { va: 5500 }, a: 25, sm: 'CH' }],
  ['par', 'Ponto do ar-condicionado', 9, 3, 9, 4, { z: 220, f: 'w', o: { va: 1100 }, a: 20, sm: 'AC' }],
  ['prede', 'Rede ou TV', 8, 3, 12, 4, { z: 30, f: 'w', o: { va: 0 }, sm: 'TV' }],
  ['qdc', 'Quadro de distribuição', 34, 8, 45, 0, { z: 130, f: 'w', o: { va: 0 }, sm: 'QD' }],
]);
// peças fixas: fazem parte da planta
add('fixo', 'Peças fixas', [
  ['fxpia', 'Pia da cozinha', 119, 56, 88, 0],
  ['fxban', 'Bancada', 120, 55, 88, 0],
  ['fxtan', 'Tanque', 53, 43, 86, 0],
  ['fxlav', 'Lavatório', 61, 41, 83, 0],
  ['fxvas', 'Vaso sanitário', 37, 70, 78, 0],
  ['fxbox', 'Box com chuveiro', 110, 73, 195, 0, { f: 'x' }],
  ['fxven', 'Saída de ar', 25, 3, 15, 0, { z: 12, f: 'wx' }],
  ['fxchu', 'Churrasqueira', 59, 48, 88, 0],
]);

// quem aparece para dar escala. Não entra no catálogo nem nas decorações
add('figura', 'Figura', [
  ['pessoa', 'Pessoa', 46, 30, 175, 0, { f: 'x' }],
  ['sentada', 'Pessoa sentada', 46, 60, 88, 0, { f: 'x' }],
]);

export const temSinal = (t: string, f: string) => !!T[t]?.f.includes(f);
/** Armário com divisões que a pessoa monta. */
export const ehArmario = (i: { t: string }) => !!T[i.t]?.o?.arm;
export const divisoes = (i: Pick<Item, 't' | 'arm'>) => i.arm ?? T[i.t]?.o?.arm ?? [coluna(1)];
/** Armário que fica no chão tem rodapé; o que está preso no alto, não. */
export const rodape = (i: { t: string; z?: number }) => ((i.z ?? T[i.t]!.z) > 0 ? 0 : RODAPE);
export const moduloDe = (t: string) => T[t]?.mod;
export const ehTomada = (i: { t: string }) => !!T[i.t]?.q;
export const ehInterruptor = (i: { t: string }) => ['int1', 'int2', 'intt', 'dim'].includes(i.t);
/** Lúmens de fábrica de uma luminária. */
export const lmBase = (t: string) => T[t]?.o?.lm ?? 800;
/** Brilho de uma luminária, ou de um spot dela, de 0 a 1. */
export const brilhoDe = (i: Pick<Item, 'off' | 'br'>, k = 0): number =>
  i.off ? 0 : Array.isArray(i.br) ? (i.br[k] ?? 0) : (i.br ?? 1);
/** O mesmo, na média dos spots. */
export const brilhoMedio = (i: Item): number => {
  const n = Array.isArray(i.br) ? Math.max(1, i.br.length) : 1;
  return Array.from({ length: n }, (_, k) => brilhoDe(i, k)).reduce((s, v) => s + v, 0) / n;
};
export const wattsBase = (t: string) => T[t]?.o?.pw ?? 0;
