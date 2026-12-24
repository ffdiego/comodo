const PADRAO = '#f2f3f7';
export const CORES = [
  '#f2f3f7',
  '#dba868',
  '#3b3f52',
  '#e9dcc6',
  '#8fa9dd',
  '#b9c8ec',
  '#f0765c',
  '#4f9a62',
  '#7d5236',
  '#ffd24a',
  '#a4602f',
  '#9b9da1',
  '#1d1f26',
];
export const NOMES = [
  'branco',
  'madeira clara',
  'grafite',
  'areia',
  'azul',
  'azul claro',
  'coral',
  'verde',
  'madeira escura',
  'amarelo',
  'couro caramelo',
  'cinza cimento',
  'preto',
];

/** Cor de uma peça: índice da paleta ou #rrggbb. Qualquer outra coisa vira branco. */
export const cor = (c?: number | string): string =>
  typeof c === 'string' ? (/^#[0-9a-f]{6}$/i.test(c) ? c : PADRAO) : (CORES[c ?? 0] ?? PADRAO);

export const PISO: Record<string, [string, string]> = {
  p: ['#f3f4f8', '#dde0ea'],
  c: ['#efd9b6', '#dcc092'],
  n: ['#ab7b55', '#94663f'],
  q: ['#9c9da0', '#85868a'],
};
/** Ordem dos pisos no sombreador. */
export const PISOS = ['p', 'c', 'n', 'q'];
