import { T } from '../catalogo';
import { copia, novoId } from '../modelo/texto';
import type { Item } from '../modelo/tipos';

/** Peça nova, com as medidas de fábrica do catálogo. */
export const criar = (t: string, o: Partial<Item> = {}): Item => {
  const q = T[t]!;
  return { id: novoId(), t, n: q.n, x: 0, y: 0, r: 0, w: q.w, d: q.d, h: q.h, c: q.c, ...copia(q.o ?? {}), ...o };
};
