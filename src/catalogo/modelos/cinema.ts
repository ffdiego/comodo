import { INOX, K } from './partes';
import type { Modelo, Pincel } from './pincel';

const listra = (b: Pincel, w: number, y: number, z: number, a: number) => {
  const n = 7;
  for (let k = 0; k < n; k++)
    b.cx(-w + (2 * w * k) / n, -w + (2 * w * (k + 1)) / n, y, y + 0.3, z, z + a, k % 2 ? '#f2efe6' : '#1b1c21');
};
export const cinema: Record<string, Modelo> = {
  telap: (b, w, d, h) => {
    // caixa no alto e tela com borda preta
    b.cx(-w - 3, w + 3, -d, d, h - 8, h, '#e9eaee');
    b.cx(-w, w, -0.4, 0.4, 2, h - 8, '#15161b');
    b.cx(-w + 4, w - 4, 0.4, 0.7, 6, h - 14, '#dfe6f5', 5);
    // uma cena de faroeste espacial: céu, sol e montanhas
    const [x0, x1, z0, z1] = [-w + 4, w - 4, 6, h - 14];
    const a = z1 - z0;
    b.cx(x0, x1, 0.7, 0.9, z0, z1, '#c4523a', 5);
    b.cx(x0, x1, 0.9, 1, z0 + a * 0.62, z1, '#5b2f4f', 5);
    b.cx(x0, x1, 0.9, 1, z0 + a * 0.44, z0 + a * 0.62, '#8f3f48', 5);
    const n = 20;
    for (let k = 0; k < n; k++) {
      const [s, e] = [(k / n) * 2 * Math.PI, ((k + 1) / n) * 2 * Math.PI];
      const r = a * 0.2;
      const c: [number, number] = [w * 0.25, z0 + a * 0.46];
      const p = (t: number): [number, number, number] => [c[0] + Math.cos(t) * r, 1.1, c[1] + Math.sin(t) * r];
      b.qd([c[0], 1.1, c[1]], p(s), p(e), [c[0], 1.1, c[1]], [0, 1, 0], '#ffd98a', 3);
    }
    for (const [x, l, k] of [
      [-0.55, 0.5, 0.46],
      [0.05, 0.42, 0.3],
      [0.62, 0.5, 0.4],
    ] as const)
      b.qd(
        [Math.max(x0, (x - l) * w), 1.3, z0],
        [Math.min(x1, (x + l) * w), 1.3, z0],
        [(x + 0.04) * w, 1.3, z0 + a * k],
        [(x - 0.04) * w, 1.3, z0 + a * k],
        [0, 1, 0],
        '#2a1c33',
      );
    b.cx(-3, 3, -1, 1, 0, 2, K);
  },
  projt: (b, w, d, h, c) => {
    for (const s of [-1, 1]) b.cx(s * w * 0.7 - 1.5, s * w * 0.7 + 1.5, d * 0.4, d * 0.7, 0, 1.5, K);
    b.cx(-w, w, -d, d - 1, 1.5, h, c);
    b.cx(w * 0.1, w * 0.8, d - 1, d, h * 0.2, h * 0.9, K);
    b.cx(w * 0.24, w * 0.66, d, d + 0.6, h * 0.32, h * 0.78, '#cfe3ff', 4);
    for (let k = 0; k < 5; k++) b.cx(-w * 0.85 + k * 2, -w * 0.85 + k * 2 + 1, d - 1, d - 0.7, h * 0.25, h * 0.8, K);
    b.ci(-w * 0.4, 0, h, h + 0.8, 2, 2, INOX);
  },
  cine: (b, w, d, h, c) => {
    // poltrona de cinema: assento dobrável, braços e porta-copo
    b.cx(-w + 3, w - 3, -d + 4, d - 14, 0, 4, K);
    for (const s of [-1, 1]) {
      const [a, e] = s < 0 ? [-w, -w + 8] : [w - 8, w];
      b.cx(a + 1, e - 1, -d + 8, d - 8, 4, 58, K);
      b.cx(a, e, -d + 6, d - 4, 58, 63, '#5c3d2a');
      b.ci((a + e) / 2, d - 9, 63, 64, 3, 3, '#0c0d12');
    }
    b.cx(-w + 9, w - 9, -d + 12, d, 34, 46, c);
    b.cx(-w + 9, w - 9, -d, -d + 11, 34, h - 14, c);
    b.cx(-w + 11, w - 11, -d + 1, -d + 13, h - 14, h, c);
    for (const x of [-0.25, 0.25]) b.cx(x * w - 0.4, x * w + 0.4, -d + 11, -d + 11.5, 46, h - 16, K);
  },
  claq: (b, w, d, h) => {
    b.cx(-w, w, -d * 0.3, d * 0.3, 0, h * 0.72, '#1b1c21');
    for (const k of [0.2, 0.42]) b.cx(-w * 0.86, w * 0.86, d * 0.3, d * 0.3 + 0.2, h * k, h * k + 0.5, '#f2efe6');
    b.cx(-w * 0.1, -w * 0.1 + 0.5, d * 0.3, d * 0.3 + 0.2, h * 0.06, h * 0.42, '#f2efe6');
    b.cx(-w, w, -d * 0.3, d * 0.3, h * 0.72, h * 0.84, '#1b1c21');
    listra(b, w, d * 0.3, h * 0.73, h * 0.1);
    // a parte de cima fica entreaberta
    b.qd(
      [-w, d * 0.3, h * 0.85],
      [w, d * 0.3, h * 0.96],
      [w, d * 0.3, h * 1.06],
      [-w, d * 0.3, h * 0.95],
      [0, 1, 0],
      '#f2efe6',
    );
    b.qd(
      [-w, -d * 0.3, h * 0.95],
      [w, -d * 0.3, h * 1.06],
      [w, d * 0.3, h * 1.06],
      [-w, d * 0.3, h * 0.95],
      [0, 0, 1],
      '#1b1c21',
    );
  },
  film: (b, w, d, h) => {
    const cor = ['#2f4a66', '#1d1f26', '#a34a35', '#3f6fb5', '#e2d9c4', '#4d5a48', '#c89a4a', '#5b2f4f'];
    const n = Math.max(4, Math.round((2 * w) / 1.5));
    const l = (2 * w) / n;
    for (let k = 0; k < n; k++) {
      const x = -w + k * l;
      b.cx(x + 0.1, x + l - 0.1, -d, d, 0, h - (k % 6 === 5 ? 1.5 : 0), cor[(k * 3) % cor.length]!);
      b.cx(x + 0.3, x + l - 0.3, d, d + 0.15, h * 0.55, h * 0.8, '#e9e6dd');
    }
  },
  pipo: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.24, c);
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        b.cx(x * (w - 1.2) - 1.2, x * (w - 1.2) + 1.2, y * (d - 1.2) - 1.2, y * (d - 1.2) + 1.2, h * 0.24, h * 0.86, c);
    b.cx(-w + 2, w - 2, -d + 2, d - 2, h * 0.24, h * 0.4, '#f4dc9a');
    for (let k = 0; k < 9; k++)
      b.ci(
        -w * 0.6 + (k % 3) * w * 0.6,
        -d * 0.6 + Math.floor(k / 3) * d * 0.6,
        h * 0.4,
        h * 0.46,
        3,
        1.6,
        '#fff2c4',
        0,
        1,
        8,
      );
    b.ci(0, 0, h * 0.62, h * 0.74, 5, 5, INOX);
    b.vd(-w + 1, w - 1, d - 1, d - 1, h * 0.24, h * 0.86);
    b.cx(-w, w, -d, d, h * 0.86, h * 0.95, c);
    b.cx(-w * 0.6, w * 0.6, -d * 0.6, d * 0.6, h * 0.95, h, c);
    b.cx(-w * 0.7, w * 0.7, d, d + 0.3, h * 0.88, h * 0.93, '#ffd24a', 4);
  },
};
