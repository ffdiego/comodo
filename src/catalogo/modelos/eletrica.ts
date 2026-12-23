import { placa } from './partes';
import type { Modelo } from './pincel';

export const eletrica: Record<string, Modelo> = {
  to10: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-2.2, 2.2, d * 0.2, d * 0.5, h * 0.5 - 2, h * 0.5 + 2, '#3b3f52');
  },
  to10d: (b, w, d, h) => {
    placa(b, w, d, h);
    for (const z of [0.3, 0.7]) b.cx(-2.2, 2.2, d * 0.2, d * 0.5, h * z - 1.8, h * z + 1.8, '#3b3f52');
  },
  to20: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-2.2, 2.2, d * 0.2, d * 0.5, h * 0.5 - 2, h * 0.5 + 2, '#c9253a');
  },
  tousb: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-2.2, 2.2, d * 0.2, d * 0.5, h * 0.62, h * 0.62 + 3.6, '#3b3f52');
    b.cx(-2, 2, d * 0.2, d * 0.5, h * 0.25, h * 0.25 + 1.5, '#2447c6');
  },
  int1: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-1.6, 1.6, d * 0.2, d, h * 0.3, h * 0.7, '#dfe3ee');
  },
  intt: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-1.6, 1.6, d * 0.2, d, h * 0.58, h * 0.86, '#dfe3ee');
    b.cx(-2.2, 2.2, d * 0.2, d * 0.5, h * 0.18, h * 0.45, '#3b3f52');
  },
  dim: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-2, 2, d * 0.2, d * 1.3, h * 0.5 - 2, h * 0.5 + 2, '#9b9da1');
  },
  prede: (b, w, d, h) => {
    placa(b, w, d, h);
    b.cx(-2, 2, d * 0.2, d * 0.5, h * 0.4, h * 0.6, '#2447c6');
  },
  pchu: (b, w, d, h) => placa(b, w, d, h),
  par: (b, w, d, h) => placa(b, w, d, h),
  qdc: (b, w, d, h) => {
    b.cx(-w, w, -d, d, 0, h, '#f4f5f7');
    b.cx(-w + 3, w - 3, d, d + 0.5, 6, h - 6, '#c4cad6');
  },
};
eletrica.int2 = eletrica.int1!;
