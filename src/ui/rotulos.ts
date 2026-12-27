import type { EstadoPonto, Modulo, TipoAbertura, TipoComodo } from '../modelo/tipos';
import type { Ferramenta } from '../estado/loja';

/** Contas sobre a casa pronta: cada uma é uma aba do botão Análises. */
export const ANALISES: [Modulo, string][] = [
  ['sol', 'Sol'],
  ['conforto', 'Conforto'],
  ['conta', 'Conta de luz'],
  ['robo', 'Robô'],
];
export const ehAnalise = (m: string): boolean => ANALISES.some(([k]) => k === m);
/** Botões da barra, na ordem do trabalho: a planta, o que vai nela e o que se confere depois. */
export const MODULOS: [Modulo | 'analises', string, string][] = [
  ['planta', 'Planta', '<path d="M3 3h18v18H3zM3 12h7M14 12h7M12 3v5M12 15v6"/>'],
  [
    'estilo',
    'Decoração',
    '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.6-2.2-.5-1.6.5-2.8 2-2.8H18a3 3 0 003-3c0-5.5-4-10-9-10zM7.5 12h.01M10 7.5h.01M15 7.5h.01"/>',
  ],
  ['pintura', 'Pintura', '<path d="M4 4h13v6H4zM17 7h3v5h-9v3M9 15h4v6H9z"/>'],
  [
    'moveis',
    'Móveis',
    '<path d="M5 11V7a3 3 0 013-3h8a3 3 0 013 3v4M3 11a2 2 0 012 2v2h14v-2a2 2 0 114 0v5H1v-5a2 2 0 012-2zM5 18v2M19 18v2"/>',
  ],
  [
    'luz',
    'Iluminação',
    '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.3 1 2.5h6c0-1.2.3-1.8 1-2.5A6 6 0 0012 3z"/>',
  ],
  ['eletrica', 'Elétrica', '<path d="M8 3v5M16 3v5M5 8h14v3a7 7 0 01-14 0zM12 18v3"/>'],
  ['analises', 'Análises', '<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>'],
  ['resumo', 'Resumo', '<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h4"/>'],
];
export const ESTADOS: Record<EstadoPonto, string> = {
  sugestao: 'Sugestão, ainda suposição',
  ok: 'Decidida, a instalar',
  existe: 'Já existe no imóvel',
};
/** "falta 1 tomada", ou nada quando não falta. */
export const tomadasFaltando = (n = 0): string =>
  n ? `${n > 1 ? 'faltam' : 'falta'} ${n} ${n > 1 ? 'tomadas' : 'tomada'}` : '';
export const ABERTURAS: Record<TipoAbertura, string> = {
  porta: 'Porta',
  janela: 'Janela',
  vidro: 'Porta de vidro',
  vao: 'Vão',
  guarda: 'Guarda-corpo',
};
export const COMODOS: [TipoComodo, string][] = [
  ['sala', 'Sala'],
  ['quarto', 'Quarto'],
  ['escritorio', 'Escritório'],
  ['cozinha', 'Cozinha'],
  ['servico', 'Área de serviço'],
  ['banheiro', 'Banheiro'],
  ['varanda', 'Varanda'],
  ['circulacao', 'Circulação'],
];
export const DICAS: Record<Ferramenta, string> = {
  parede: 'Clique no começo e no fim da parede.',
  comodo: 'Clique em dois cantos opostos do cômodo, por dentro das paredes.',
  corte: 'Clique no começo e no fim da linha de corte. Ela pode ficar em um cômodo ou atravessar a casa.',
  porta: 'Clique na parede onde fica a porta.',
  janela: 'Clique na parede onde fica a janela.',
  vidro: 'Clique na parede da porta de vidro.',
  vao: 'Clique na parede para abrir um vão.',
  guarda: 'Clique na parede que vira guarda-corpo.',
};
