import { K } from './partes';
import type { Modelo } from './pincel';

const LATAO = '#c9a24b';

/** Peças que organizam uma sala comprida: banco de vagão, almofadão e caixa de som de torre. */
export const composicoes: Record<string, Modelo> = {
  boot: (b, w, d, h, c) => {
    // encosto alto estofado em gomos, com moldura de madeira e friso de latão
    const mad = '#5a2f22';
    b.cx(-w, w, -d, -d + 5, 0, h, mad);
    b.cx(-w, w, -d + 5, d - 4, 0, 34, mad);
    b.cx(-w + 2, w - 2, -d + 5, d, 34, 46, c);
    const n = Math.max(3, Math.round((2 * w) / 18));
    const g = (2 * w - 6) / n;
    for (let q = 0; q < n; q++) b.cx(-w + 3 + q * g + 0.5, -w + 3 + (q + 1) * g - 0.5, -d + 5, -d + 14, 48, h - 12, c);
    b.cx(-w, w, -d, -d + 7, h - 4, h, LATAO);
  },
  almo: (b, w, d, h, c) => {
    // almofadão de chão, com a borda mais fina que o meio
    b.cx(-w, w, -d, d, h * 0.25, h * 0.7, c);
    b.cx(-w + 3, w - 3, -d + 3, d - 3, 0, h, c);
    b.ci(0, 0, h, h + 0.4, 1.8, 1.8, '#e9dcc6', 0, 1, 10);
  },
  caix: (b, w, d, h, c) => {
    // caixa de som de torre: corneta em cima e dois alto-falantes
    b.cx(-w, w, -d, d - 1.5, 3, h, c);
    b.cx(-w + 3, w - 3, -d + 3, d - 4, 0, 3, K);
    b.cx(-w + 2, w - 2, d - 1.5, d - 0.6, 6, h - 3, '#26221f');
    const cone = (z: number, r: number) => {
      // disco em pé, em fatias
      const n = 18;
      for (const [raio, y, cor] of [
        [r, d - 0.4, '#8d8577'],
        [r * 0.86, d - 0.2, '#15171d'],
        [r * 0.34, d, LATAO],
      ] as const)
        for (let k = 0; k < n; k++) {
          const [s, e] = [(k / n) * 2 * Math.PI, ((k + 1) / n) * 2 * Math.PI];
          b.qd(
            [0, y, z],
            [Math.cos(s) * raio, y, z + Math.sin(s) * raio],
            [Math.cos(e) * raio, y, z + Math.sin(e) * raio],
            [0, y, z],
            [0, 1, 0],
            cor,
          );
        }
    };
    const r = Math.min(w - 4, h * 0.16);
    cone(h * 0.24, r);
    cone(h * 0.58, r);
    b.cx(-w + 5, w - 5, d - 0.6, d, h * 0.8, h * 0.92, LATAO);
    b.cx(-w + 7, w - 7, d - 0.3, d + 0.2, h * 0.82, h * 0.9, K);
  },
};
