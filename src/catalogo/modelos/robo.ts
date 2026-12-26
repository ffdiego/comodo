import { K } from './partes';
import type { Modelo, Pincel } from './pincel';

/** O robô é a única parte redonda do modelo: a conta da limpeza usa isso para separar ele da base. */
const disco = (b: Pincel, y: number, r: number, c: string) => {
  b.ci(0, y, 1, 8, r, r, c, 0, 1, 28);
  b.ci(0, y, 8, 9.7, r * 0.26, r * 0.26, K, 0, 1, 16);
};
/** Robô aspirador parado na base, de frente para o cômodo. */
export const robo: Record<string, Modelo> = {
  robo: (b, w, d, h, c) => {
    b.cx(-w * 0.38, w * 0.38, -d, -d + 9, 0, h, c);
    disco(b, d - w, w - 0.5, c);
  },
  roboe: (b, w, d, h, c) => {
    b.cx(-w, w, -d, -d + 14, 0, h, c);
    b.cx(-w, w, -d + 14, -d + 34, 14, h, c);
    b.cx(-w + 2, w - 2, -d + 34, -d + 34.5, h * 0.5, h - 3, K);
    disco(b, d - w, w - 0.5, c);
  },
};
