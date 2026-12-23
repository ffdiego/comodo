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
    // aro, fundo e disjuntores, atrás de uma porta transparente
    b.cx(-w, w, -d, d - 2.5, 0, h, '#dfe3ee');
    b.cx(-w, w, d - 2.5, d, 0, 3, '#f4f5f7');
    b.cx(-w, w, d - 2.5, d, h - 3, h, '#f4f5f7');
    b.cx(-w, -w + 3, d - 2.5, d, 3, h - 3, '#f4f5f7');
    b.cx(w - 3, w, d - 2.5, d, 3, h - 3, '#f4f5f7');
    const filas = Math.max(1, Math.floor((h - 8) / 15));
    const n = Math.max(2, Math.floor((2 * w - 10) / 2.6));
    const y = d - 2.5;
    for (let l = 0; l < filas; l++) {
      const z = h - 6 - ((h - 10) * (l + 1)) / filas + ((h - 10) / filas - 9) / 2 + 2;
      b.cx(-w + 4, w - 4, y, y + 0.2, z - 1.5, z + 10.5, '#b9bec8');
      for (let k = 0; k < n; k++) {
        const x = -n * 1.3 + k * 2.6;
        const geral = !l && k < 2; // o disjuntor geral é o primeiro da fila de cima
        b.cx(x + 0.1, x + 2.5, y + 0.2, y + 1.2, z, z + 9, '#fbfbfb');
        b.cx(x + 0.7, x + 1.9, y + 1.2, y + 1.8, z + 4.2, z + 6.4, geral ? '#c9253a' : '#23262f');
      }
    }
    b.vd(-w + 3, w - 3, d - 0.3, d - 0.3, 3, h - 3);
    b.cx(w - 5.5, w - 4, d - 0.3, d + 0.4, h / 2 - 2.5, h / 2 + 2.5, '#8a93a8');
  },
};
eletrica.int2 = eletrica.int1!;
