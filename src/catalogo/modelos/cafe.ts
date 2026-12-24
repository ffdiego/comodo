import { INOX, K } from './partes';
import type { Modelo } from './pincel';

/** Café: máquina, moedor e o que fica em volta deles no balcão. */
export const cafe: Record<string, Modelo> = {
  espr: (b, w, d, h, c) => {
    const corpo = h * 0.86;
    // base com a grade, corpo atrás e cabeçote avançado em cima
    b.cx(-w, w, -d, d, 0.8, h * 0.16, c);
    b.cx(-w + 2, w - 2, -d * 0.05, d - 1.5, h * 0.16, h * 0.17, K);
    b.cx(-w, w, -d, -d * 0.15, h * 0.16, corpo, c);
    b.cx(-w, w, -d * 0.15, d * 0.55, h * 0.62, corpo, c);
    b.cx(-w + 1, w - 1, d * 0.55, d * 0.55 + 0.4, h * 0.66, corpo - 1.5, INOX);
    b.ci(-w * 0.45, d * 0.62, h * 0.74, h * 0.8, 1.8, 1.8, K);
    b.cx(w * 0.2, w * 0.7, d * 0.55 + 0.4, d * 0.55 + 0.7, h * 0.76, h * 0.78, '#ffd9a3', 4);
    // grupo, porta-filtro com cabo e xícara embaixo
    b.ci(-w * 0.12, d * 0.2, h * 0.52, h * 0.62, 3.4, 3.8, INOX);
    b.ci(-w * 0.12, d * 0.2, h * 0.47, h * 0.52, 2.4, 3.4, '#7a7f89');
    b.cx(-w * 0.12 - 1.2, -w * 0.12 + 1.2, d * 0.35, d + 5, h * 0.49, h * 0.55, '#4b3020');
    b.ci(-w * 0.12, d * 0.2, h * 0.17, h * 0.33, 2.2, 3, '#f4f1ea');
    // vaporizador
    b.cx(w * 0.72, w * 0.72 + 0.9, d * 0.38, d * 0.38 + 0.9, h * 0.25, h * 0.62, INOX);
    // xícaras aquecendo em cima
    b.cx(-w + 1, w - 1, -d + 1, d * 0.5, corpo, corpo + 0.6, INOX);
    for (const x of [-0.55, 0.05, 0.62]) b.ci(x * w, -d * 0.35, corpo + 0.6, h, 2.2, 3, '#f4f1ea');
  },
  moed: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.08, c);
    b.cx(-w * 0.8, w * 0.8, -d, d * 0.15, h * 0.08, h * 0.62, c);
    b.cx(-w * 0.35, w * 0.35, d * 0.15, d * 0.6, h * 0.44, h * 0.52, K);
    b.ci(0, d * 0.45, h * 0.08, h * 0.26, 3, 3.4, INOX);
    // funil com os grãos
    b.ci(0, -d * 0.4, h * 0.62, h * 0.84, w * 0.45, w * 0.85, '#4a2d1c');
    b.ci(0, -d * 0.4, h * 0.84, h * 0.97, w * 0.85, w * 0.95, '#b7bcc4');
    b.ci(0, -d * 0.4, h * 0.97, h, w * 0.98, w * 0.98, K);
  },
  xica: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 1.2, '#8a5a35');
    b.ci(-w * 0.62, 0, 1.2, h * 0.88, w * 0.27, w * 0.27, '#4a2d1c');
    b.ci(-w * 0.62, 0, h * 0.88, h, w * 0.29, w * 0.29, '#c9a47a');
    for (const [x, y] of [
      [0.02, -0.35],
      [0.55, -0.35],
      [0.3, 0.45],
    ] as const) {
      b.ci(x * w, y * d, 1.2, 1.8, 3.4, 3.8, c);
      b.ci(x * w, y * d, 1.8, h * 0.58, 1.8, 2.8, c);
    }
  },
};
