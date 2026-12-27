/** Medidas em cm, x para a direita, y para baixo, z = altura. */
export type Ponto = [number, number];
export type Ponto3 = [number, number, number];
/** x mínimo, y mínimo, x máximo, y máximo */
export type Caixa = [number, number, number, number];
export type Poligono = Ponto[];

// ---------- planta base: o que não muda ----------
/** Linha de centro de (x1,y1) até (x2,y2), com espessura `e`. */
export interface Parede {
  id: string;
  nome?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  e: number;
  /** de que ela é feita. Sem ele vale o material da construção */
  mat?: MaterialParede;
  /** o que há do outro lado, quando não é um cômodo da planta. Sem ele é a rua */
  divisa?: 'rua' | 'vizinho';
}
export type MaterialParede = 'concreto' | 'ceramico' | 'bloco' | 'tijolo' | 'drywall';
export type TipoVidro = 'comum' | 'laminado' | 'fume' | 'pelicula' | 'duplo';
/** De que a casa é feita, para as contas de calor. O que faltar é suposto. */
export interface Construcao {
  externas?: MaterialParede;
  internas?: MaterialParede;
  /** cor da pintura de fora */
  cor?: 'clara' | 'media' | 'escura';
  vidro?: TipoVidro;
  acima?: 'vizinho' | 'cobertura';
  abaixo?: 'vizinho' | 'solo';
}
export type TipoAbertura = 'porta' | 'janela' | 'vidro' | 'guarda' | 'vao';
/** `pos` é a distância do começo da parede até o começo da abertura. */
export interface Abertura {
  id: string;
  tipo: TipoAbertura;
  nome?: string;
  parede: string;
  pos: number;
  l: number;
  h?: number;
  peitoril?: number;
  dobradica?: 'inicio' | 'fim';
  lado?: number;
  fechada?: boolean;
}
export type TipoComodo =
  'sala' | 'quarto' | 'escritorio' | 'cozinha' | 'servico' | 'banheiro' | 'varanda' | 'circulacao';
/** Retângulo: canto superior esquerdo, largura e profundidade. */
export interface Area {
  x: number;
  y: number;
  l: number;
  p: number;
}
export interface Comodo {
  id: string;
  nome: string;
  tipo: TipoComodo;
  areas: Area[];
  /** se dá para pôr ar-condicionado; sem isso, vale o costume para o tipo de cômodo */
  ar?: boolean;
  /** quantas tomadas a obra entrega nele, sem contar o ponto do ar; sem isso, ninguém informou */
  tomadas?: number;
}
export interface Bloco extends Area {
  id: string;
  tipo: 'shaft' | 'sanca';
  nome?: string;
}
/** O que móveis, luminárias, pontos elétricos e peças fixas têm em comum. x,y = centro. */
export interface Peca {
  id: string;
  /** tipo no catálogo */
  t: string;
  n: string;
  x: number;
  y: number;
  /** ângulo em graus */
  r: number;
  w: number;
  d: number;
  h?: number;
  /** altura do piso; sem ela vale a do catálogo */
  z?: number;
  /** índice da paleta ou #rrggbb */
  c?: number | string;
  /** espelhada (box) ou apontada para baixo (trilho) */
  m?: number;
}
export type PecaFixa = Peca;

/** Linha de corte: a vista 2D de quem para nela e olha para um dos lados. */
export interface Corte {
  id: string;
  nome: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** -1 olha para o outro lado da linha */
  lado?: number;
}

export interface Planta {
  formato: typeof FORMATO_PLANTA;
  nome: string;
  peDireito: number;
  notas?: string;
  /** para onde o norte aponta no desenho, em graus no sentido horário: 0 é para cima. Sem ele, ninguém informou */
  norte?: number;
  /** onde fica a casa, para o caminho do sol. Fuso em horas do UTC */
  lugar?: { nome: string; lat: number; lon: number; fuso: number };
  /**
   * O que faz sombra na casa por fora: o resto do prédio e as construções perto. Não aparece no desenho.
   * z e h = base e topo, a partir do piso da casa. Sem eles, vem de baixo e passa do alcance da sombra.
   */
  vizinhos?: (Area & { z?: number; h?: number })[];
  construcao?: Construcao;
  paredes: Parede[];
  aberturas: Abertura[];
  comodos: Comodo[];
  blocos: Bloco[];
  fixos: PecaFixa[];
  /** vistas guardadas, valem para todas as decorações */
  cortes?: Corte[];
  /** pasta de decorações prontas do aplicativo que servem para esta planta */
  colecao?: string;
  /** decoração que veio junto com o arquivo */
  decoracaoPadrao?: DecoracaoPadrao;
}
export const FORMATO_PLANTA = 'planta-simples/1';

// ---------- decoração: o que vai por cima da planta ----------
/** O vão do armário tem porta ou é vazado. */
export type Frente = 'porta' | 'vazado';
/** Vão do armário: altura em proporção aos outros da coluna. */
export interface Nicho {
  a: number;
  f: Frente;
}
/** Coluna do armário: largura em proporção às outras, e os vãos de cima para baixo. */
export interface Coluna {
  l: number;
  v: Nicho[];
}
export type EstadoPonto = 'sugestao' | 'ok' | 'existe';
export interface Item extends Peca {
  /** imagem do quadro */
  arte?: string;
  /** divisões do armário sob medida, da esquerda para a direita de quem olha de frente */
  arm?: Coluna[];
  /** modelo do robô aspirador */
  rob?: string;
  // iluminação
  /** número de spots */
  s?: number;
  lm?: number;
  /** temperatura de cor, em kelvin */
  k?: number;
  pw?: number;
  off?: boolean;
  /** brilho da cena de luz, de 0 a 1: um para a peça toda ou um por spot. Como `off`, é só teste */
  br?: number | number[];
  // elétrica
  va?: number;
  /** id do circuito */
  ci?: string;
  st?: EstadoPonto;
  /** ids das luminárias que o interruptor comanda */
  cmd?: string[];
  /** capacidade do ar-condicionado, em BTU/h */
  btu?: number;
}
export interface Circuito {
  id: string;
  n: string;
  /** tensão */
  v: number;
}
export type Piso = 'p' | 'c' | 'n' | 'q';
export interface Decoracao {
  /** um piso para a casa toda, ou um por cômodo */
  piso: Piso | Record<string, Piso>;
  /**
   * Pintura: 'k' (cimento queimado) ou #rrggbb. A chave é `parede@comodo`, o lado da parede que dá para o cômodo
   * (`parede@` é o lado de fora), ou só o id da parede, que vale para os dois lados.
   */
  acab: Record<string, string>;
  itens: Item[];
  circuitos: Circuito[];
}
export interface DecoracaoPadrao extends Decoracao {
  nome?: string;
}

/** Cena de luz de um cômodo, para lâmpadas inteligentes: brilho de cada luminária pelo id. A que falta fica apagada. */
export interface CenaLuz {
  n: string;
  luz: Record<string, number | number[]>;
}
/** Decoração de um cômodo só. Na pintura, as chaves são sempre `parede@comodo`. */
export interface DecoracaoComodo {
  nome: string;
  /** uma frase sobre o que ela tem de diferente */
  nota?: string;
  comodo: string;
  piso: Piso;
  acab: Record<string, string>;
  itens: Item[];
  cenas?: CenaLuz[];
}
/** Vem com a planta e não muda. O mesmo `estilo` em todos os cômodos vira uma opção para a casa toda. */
export interface Pronta extends DecoracaoComodo {
  id: string;
  estilo: string;
  /** nome do arranjo dos móveis, quando o estilo tem mais de um para o cômodo. O primeiro não tem */
  layout?: string;
  /** layout de outro cômodo que completa este */
  com?: string;
}
/** Criada pela pessoa a partir de uma pronta. */
export interface Minha extends DecoracaoComodo {
  planta: string;
  ord: number;
  /** decoração de que ela partiu */
  de?: string;
}
/** O que está montado em uma planta: a decoração de cada cômodo e os circuitos, que são da casa toda. */
export interface Montagem {
  comodos: Record<string, string>;
  circuitos: Circuito[];
  /** o que a pessoa informou para a conta de luz, no lugar do sugerido. As chaves estão em src/energia */
  conta?: Record<string, number>;
}
/** A casa inteira, juntando a decoração de cada cômodo. */
export interface Casa extends Decoracao {
  piso: Record<string, Piso>;
}
/** Formato antigo: uma decoração salva para a casa toda. Só é lida, para virar decorações por cômodo. */
export interface Versao extends Decoracao {
  nome: string;
  ord: number;
  planta: string;
}
export interface MovelProprio {
  n: string;
  cl: string;
  /** tipo do catálogo que empresta o modelo 3D */
  base: string;
  w: number;
  d: number;
  h: number;
  c?: number | string;
}
export interface PrecoAnotado {
  /** reais por peça. Zero quer dizer que a pessoa já tem */
  v: number;
}
export interface Dados {
  plantas: Record<string, Planta>;
  /** por planta */
  montagens: Record<string, Montagem>;
  decoracoes: Record<string, Minha>;
  catalogo: Record<string, MovelProprio>;
  /** preços que a pessoa anotou, no lugar dos estimados. A chave é a peça com as medidas */
  precos: Record<string, PrecoAnotado>;
}
export type Colecao = keyof Dados;

export type Modulo =
  'estilo' | 'planta' | 'pintura' | 'moveis' | 'luz' | 'eletrica' | 'sol' | 'conforto' | 'conta' | 'robo' | 'resumo';
/** [id da peça, texto, id da abertura] */
export type Aviso = [string, string, string?];
