import { T, moduloDe } from '../catalogo';
import type { Caixa, Peca } from '../modelo/tipos';
import type { Geometria } from './derivar';
import { bb, poly } from './poligonos';

// espaço livre dos quatro lados da peça
export function folgas(G: Geometria, itens: Peca[], me: Peca): [Caixa, { l: number; r: number; t: number; b: number }] {
  const b = bb(poly(me)),
    li = (i: Peca) => !['moveis', 'fixo'].includes(moduloDe(i.t) ?? '') || /[px]/.test(T[i.t]!.f),
    m = { l: 1e4, r: 1e4, t: 1e4, b: 1e4 };
  const O = [...G.pecas, ...G.blocos, ...G.vaos.filter((v) => v.ab.tipo !== 'vao')]
    .map((p) => bb(p.poly))
    .concat(li(me) ? [] : [...itens, ...G.P.fixos].filter((i) => i.id !== me.id && !li(i)).map((i) => bb(poly(i))));
  for (const o of O) {
    const oy = Math.min(b[3], o[3]) - Math.max(b[1], o[1]) > 2,
      ox = Math.min(b[2], o[2]) - Math.max(b[0], o[0]) > 2;
    if (oy && o[2] <= b[0] + 1) m.l = Math.min(m.l, b[0] - o[2]);
    if (oy && o[0] >= b[2] - 1) m.r = Math.min(m.r, o[0] - b[2]);
    if (ox && o[3] <= b[1] + 1) m.t = Math.min(m.t, b[1] - o[3]);
    if (ox && o[1] >= b[3] - 1) m.b = Math.min(m.b, o[1] - b[3]);
  }
  return [b, m];
}
