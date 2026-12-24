import { T } from '../catalogo';
import type { Peca } from '../modelo/tipos';
import { hit, poly } from './poligonos';

// altura do apoio: peça com sinal "s" sobe para cima do móvel que estiver embaixo
export const base = (i: Peca, itens: Peca[], fixos: Peca[] = []): number => {
  const t = T[i.t];
  if (!t) return 0;
  if (i.z != null) return i.z;
  if (!t.f.includes('s')) return t.z;
  let z = 0;
  for (const j of [...itens, ...fixos]) {
    const q = T[j.t];
    if (!q || j.id === i.id || !['moveis', 'fixo'].includes(q.mod) || /[psx]/.test(q.f)) continue;
    const topo = (j.z ?? q.z) + (j.h || q.h);
    if (
      topo < 125 &&
      hit(
        [
          [i.x - 3, i.y - 3],
          [i.x + 3, i.y - 3],
          [i.x + 3, i.y + 3],
          [i.x - 3, i.y + 3],
        ],
        poly(j),
      )
    )
      z = Math.max(z, topo);
  }
  return z;
};

/** Pias e bancadas da planta que uma bancada de pedra nova substitui. Elas somem do desenho. */
export const trocadas = (itens: Peca[], fixos: Peca[]): Set<string> => {
  const pedras = itens.filter((i) => i.t === 'pedra').map(poly);
  return new Set(
    fixos.filter((f) => ['fxpia', 'fxban'].includes(f.t) && pedras.some((p) => hit(p, poly(f)))).map((f) => f.id),
  );
};
