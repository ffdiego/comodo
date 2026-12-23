import { K, INOX, LOU } from './partes';
import type { Modelo } from './pincel';

export const fixos: Record<string, Modelo> = {
  fxpia: (b, w, d, h) => {
    b.cx(-w, w, -d + 2, d - 2, 8, h - 4, '#dfe1e6');
    b.cx(-w, w, -d, d, h - 4, h, '#33363f');
    b.cx(-24, 24, -d * 0.32, d * 0.74, h - 1, h + 0.6, INOX);
    b.ci(0, -d + 11, h, h + 24, 1.6, 1.6, '#c9ccd3');
    b.cx(-1, 1, -d + 10, -d + 27, h + 22, h + 24, '#c9ccd3');
  },
  fxban: (b, w, d, h) => {
    b.cx(-w, w, -d + 2, d - 2, 8, h - 4, '#dfe1e6');
    b.cx(-w, w, -d, d, h - 4, h, '#33363f');
  },
  fxtan: (b, w, d, h) => {
    b.cx(-w + 4, w - 4, -d + 2, d - 4, 0, 60, '#eef0f3');
    b.cx(-w, w, -d, d, 60, h, LOU);
    b.cx(-w + 6, w - 6, -d + 9, d - 6, h - 1, h + 0.6, '#c4cad6');
  },
  fxlav: (b, w, d, h) => {
    b.cx(-w + 2, w - 2, -d, d - 2, 50, h - 5, '#d8c3a4');
    b.cx(-w, w, -d, d, h - 5, h - 1, LOU);
    b.ci(0, 1, h - 1, h, 15, 15, '#c4cad6');
    b.ci(0, -d + 5, h - 1, h + 11, 1.4, 1.4, '#c9ccd3');
    b.cx(-1, 1, -d + 5, -d + 16, h + 9, h + 11, '#c9ccd3');
  },
  fxvas: (b, w, d, h) => {
    b.cx(-w, w, -d, -d + 18, 0, h, LOU);
    b.ci(0, d - 23, 0, 40, 14, w * 1.08, LOU, 0, 1.16);
    b.ci(0, d - 23, 40, 41.5, w * 0.72, w * 0.72, '#c4cad6', 0, 1.16);
  },
  fxbox: (b, w, d, h, c, i) => {
    b.vd(-w, w, d, d, 0, h);
    b.cx(-w, w, d - 1, d + 1, h, h + 3, K);
    const s = i.m ? -1 : 1,
      x = -s * (w - 6);
    b.cx(Math.min(x, x + s * 26), Math.max(x, x + s * 26), -1, 1, h + 9, h + 11, INOX);
    b.ci(x + s * 26, 0, h + 2, h + 10, 9, 5, LOU);
  },
  fxven: (b, w, d, h) => {
    b.cx(-w, w, -d, d - 1, 0, h, '#8b95aa');
    for (let z = 1; z < h - 1; z += 3) b.cx(-w + 1, w - 1, d - 1, d, z, z + 1.6, LOU);
  },
  fxchu: (b, w, d, h) => {
    b.cx(-w, w, -d, d, 0, h - 6, '#6f6a67', 3);
    b.cx(-w - 1, w + 1, -d, d + 1, h - 6, h - 2, '#2a2a2e');
    b.cx(-w + 5, w - 5, -d + 8, d - 5, h - 2, h, '#15161a');
    const n = 9;
    for (let k = 0; k < n; k++)
      b.cx(-w + 7 + (k * (2 * w - 14)) / n, -w + 9 + (k * (2 * w - 14)) / n, -d + 8, d - 5, h, h + 2, '#9ea1a8');
  },
};
