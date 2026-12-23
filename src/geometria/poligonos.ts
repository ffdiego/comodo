import type { Caixa, Peca, Poligono, Ponto } from '../modelo/tipos';

export const RAD = Math.PI / 180;
export const poly = (i: Pick<Peca, 'x' | 'y' | 'r' | 'w' | 'd'>): Poligono => {
  const c = Math.cos(i.r * RAD),
    s = Math.sin(i.r * RAD),
    w = i.w / 2,
    d = i.d / 2;
  return (
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ] as Ponto[]
  ).map(([x, y]): Ponto => [i.x + x * c - y * s, i.y + x * s + y * c]);
};
/** Meio das duas laterais: a da esquerda e a da direita de quem olha a peça de frente. */
export const pontas = (i: Pick<Peca, 'x' | 'y' | 'r' | 'w'>): [Ponto, Ponto] => {
  const x = (Math.cos(i.r * RAD) * i.w) / 2,
    y = (Math.sin(i.r * RAD) * i.w) / 2;
  return [
    [i.x - x, i.y - y],
    [i.x + x, i.y + y],
  ];
};
export const ret = (x: number, y: number, l: number, p: number): Poligono => [
  [x, y],
  [x + l, y],
  [x + l, y + p],
  [x, y + p],
];
export const bb = (p: Poligono): Caixa => [
  Math.min(...p.map((q) => q[0])),
  Math.min(...p.map((q) => q[1])),
  Math.max(...p.map((q) => q[0])),
  Math.max(...p.map((q) => q[1])),
];
// sobreposição de polígonos convexos, com folga de 1,5 cm
export const hit = (A: Poligono, B: Poligono): boolean => {
  for (const p of [A, B])
    for (let k = 0; k < p.length; k++) {
      const a = p[k],
        b = p[(k + 1) % p.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.01) continue;
      const nx = (b[1] - a[1]) / l,
        ny = (a[0] - b[0]) / l,
        f = (q: Ponto) => q[0] * nx + q[1] * ny,
        u = A.map(f),
        v = B.map(f);
      if (Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v)) < 1.5) return false;
    }
  return true;
};
export const dentro = (x: number, y: number, p: Poligono): boolean => {
  // ponto em polígono
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
      r = !r;
  return r;
};
