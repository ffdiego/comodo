import { brilhoDe } from '../pecas';
import { K } from './partes';
import { blocos } from './retrogamer';
import type { Item } from '../../modelo/tipos';
import { spots, type Modelo, type Pincel } from './pincel';

export const luminarias: Record<string, Modelo> = {
  track: (b, w, d, h, c, i) => {
    b.cx(-w, w, -1.8, 1.8, h - 4, h - 0.5, c);
    for (const [k, q] of spots(i).entries()) {
      const aceso = brilhoDe(i as Item, k) > 0;
      const [luz, m] = aceso ? (['#ffc777', 4] as const) : (['#4a4642', 0] as const);
      b.cx(q - 1, q + 1, -1, 1, h - 12, h - 4, c);
      if (i.m) {
        b.ci(q, 0, h - 24, h - 10, 4, 4, c);
        b.ci(q, 0, h - 25, h - 24, 3.6, 3.6, luz, m);
      } else {
        b.cx(q - 4, q + 4, -5, 6, h - 21, h - 9, c);
        b.cx(q - 3, q + 3, 6, 6.4, h - 20, h - 11, luz, m);
        b.cx(q - 3, q + 3, -1, 6, h - 21.6, h - 21, luz, m);
      }
    }
  },
  pend: (b, w, d, h, c) => {
    b.cx(-0.5, 0.5, -0.5, 0.5, 24, h, K);
    b.ci(0, 0, 2, 24, w, w * 0.2, c);
    b.ci(0, 0, -2, 4, 4, 4, '#ffc777', 4);
  },
  plaf: (b, w, d, h, c) => {
    b.ci(0, 0, h - 3, h, w, w, c, 0, d / w, 28);
    b.ci(0, 0, 0, h - 3, w * 0.86, w * 0.92, '#ffe0b0', 4, d / w, 28);
  },
  spot: (b, w, d, h, c) => {
    b.ci(0, 0, 1, h, w, w, c);
    b.ci(0, 0, 0, 1, w * 0.8, w * 0.8, '#ffc777', 4);
  },
  arand: (b, w, d, h, c) => {
    b.cx(-3, 3, -d, d - 4, h * 0.4, h * 0.6, c);
    b.cx(-w, w, -d * 0.3, d, 2, h - 2, c);
    b.cx(-w + 1.5, w - 1.5, -d * 0.3 + 1.5, d - 1.5, h - 2, h - 1, '#ffc777', 4);
    b.cx(-w + 1.5, w - 1.5, -d * 0.3 + 1.5, d - 1.5, 1, 2, '#ffc777', 4);
  },
  stand: (b, w, d, h, c) => {
    b.ci(0, 0, 0, 2, w * 0.85, w * 0.85, c);
    b.ci(0, 0, 2, h - 24, 1.2, 1.2, c);
    b.ci(0, 0, h - 26, h, w, w * 0.72, '#ffcf94', 4);
  },
  lamp: (b, w, d, h, c) => {
    b.ci(0, 0, 0, 2, w * 0.6, w * 0.6, c);
    b.ci(0, 0, 2, h - 16, 1, 1, c);
    b.ci(0, 0, h - 18, h - 1, w, w * 0.65, '#ffcf94', 4);
  },
  led: (b, w) => b.cx(-w, w, -1, 1, 0, 3, '#ffc777', 4),
  ledb: (b, w, d, h, c) => {
    b.cx(-w, w, -1.5, 1.5, 1, 3, c);
    b.cx(-w, w, -1.2, 1.2, 0, 1, '#ffc777', 4);
  },
  cord: (b, w, d, h) => {
    let q = -w;
    while (q < w) {
      const e = Math.min(w, q + 22);
      b.cx(q, e, -0.4, 0.4, h, h + 0.8, K);
      b.ci((q + e) / 2, 0, h - 9, h - 1, 2.6, 2, '#ffc777', 4, 1, 8);
      q = e;
    }
  },
  globo: (b, w, d, h, c) => {
    b.cx(-0.4, 0.4, -0.4, 0.4, 2 * w, h, K);
    b.ci(0, 0, 2 * w - 1, 2 * w + 4, 3, 2, c);
    esfera(b, 0, 0, w, w, '#ffe3bd');
  },
  papel: (b, w, d, h, c) => {
    // balão de papel de arroz com aros
    b.cx(-0.3, 0.3, -0.3, 0.3, 1.5 * w, h, K);
    esfera(b, 0, 0, w * 0.76, w, '#ffe8c8', 0.76);
    for (const z of [0.3, 0.55, 0.8, 1, 1.2]) {
      const r = w * Math.sqrt(1 - (z - 0.76) ** 2 / 0.76 ** 2) + 0.3;
      b.ci(0, 0, w * z - 0.3, w * z + 0.3, r, r, c, 0, 1, 24);
    }
  },
  palha: (b, w, d, h, c) => {
    b.cx(-0.4, 0.4, -0.4, 0.4, w * 1.1, h, K);
    const n = 6;
    for (let q = 0; q < n; q++) {
      const [a, e] = [q / n, (q + 0.72) / n];
      const r = (t: number) => w * Math.cos(t * 1.25);
      b.ci(0, 0, w * 1.1 * a, w * 1.1 * e, r(a), r(e), q % 2 ? c : '#a9793f', 0, 1, 24);
    }
    b.ci(0, 0, 2, 9, 3.5, 3, '#ffc777', 4);
  },
  sput: (b, w, d, h, c) => {
    const m = h * 0.45;
    b.cx(-0.7, 0.7, -0.7, 0.7, m, h, c);
    esfera(b, 0, 0, m, 4, c, 1, 0);
    for (const [x, y, z] of BRACOS) {
      const [X, Y, Z] = [x * (w - 6), y * (d - 6), m + z * m * 0.7];
      for (let k = 0; k < 8; k++) {
        const t = k / 8;
        const [px, py, pz] = [X * (t + 0.06), Y * (t + 0.06), m + (Z - m) * (t + 0.06)];
        const l = 0.7 + Math.max(Math.abs(X), Math.abs(Y)) / 16;
        b.cx(
          px - (Math.abs(x) > 0.3 ? l : 0.6),
          px + (Math.abs(x) > 0.3 ? l : 0.6),
          py - 0.6,
          py + 0.6,
          pz - 0.6,
          pz + 0.6,
          c,
        );
      }
      esfera(b, X, Y, Z, 5.5, '#ffe3bd');
    }
  },
  arco: (b, w, d, h, c) => {
    // base pesada de um lado e a cúpula na ponta do arco
    b.ci(-w + 15, 0, 0, 5, 15, 15, '#e9e4da');
    const n = 16;
    const [x0, x1] = [-w + 15, w - 16];
    b.cx(x0 - 1, x0 + 1, -1, 1, 5, h * 0.55, c);
    for (let q = 0; q < n; q++) {
      const at = (t: number) => {
        const a = Math.PI * (1 - t * 0.92);
        return [(x0 + x1) / 2 + ((x1 - x0) / 2) * Math.cos(a), h * 0.55 + h * 0.44 * Math.sin(a)] as const;
      };
      const [p, u] = [at(q / n), at((q + 1) / n)];
      b.cx(
        Math.min(p[0], u[0]) - 0.8,
        Math.max(p[0], u[0]) + 0.8,
        -0.9,
        0.9,
        Math.min(p[1], u[1]) - 0.8,
        Math.max(p[1], u[1]) + 0.8,
        c,
      );
    }
    b.ci(x1, 0, h * 0.52, h * 0.66, 16, 5, c);
    b.ci(x1, 0, h * 0.515, h * 0.52, 13, 13, '#ffc777', 4);
  },
  neon: (b, w, d, h, c) => {
    const u = (2 * w) / 17;
    const z = (h - 7 * u) / 2;
    blocos(b, CODIGO, { x: c }, [-w, z], u, [-d + 1, d], 5);
  },
  neonc: (b, w, d, h, c) => {
    const u = Math.min((2 * w) / 12, h / 11);
    blocos(b, XICARA, { x: c, v: '#fff1d6' }, [-6 * u, 0], u, [-d + 1, d], 5);
  },
  neonr: (b, w, d, h, c) => {
    const u = Math.min((2 * w) / 7, h / 11);
    blocos(b, RAIO, { x: c }, [-3.5 * u, 0], u, [-d + 1, d], 5);
  },
  marq: (b, w, d, h, c) => {
    // caixa de luz de cinema, com lâmpadas na borda
    b.cx(-w, w, -d, d - 1, 0, h, c);
    b.cx(-w + 3, w - 3, d - 1, d - 0.6, 3, h - 3, '#fff0cf', 4);
    const u = Math.min((2 * w - 12) / 17, (h - 9) / 5);
    blocos(b, CINE, { x: '#b3261e' }, [-8.5 * u, (h - 5 * u) / 2], u, [d - 0.6, d], 5);
    const n = Math.round(w / 3.5);
    for (let k = 0; k <= n; k++)
      for (const z of [1.5, h - 1.5])
        b.cx(-w + 1 + ((2 * w - 3) * k) / n, -w + 2 + ((2 * w - 3) * k) / n, d - 1, d, z - 0.6, z + 0.6, '#ffc777', 4);
  },
  refl: (b, w, d, h, c) => {
    // refletor de estúdio, com abas, em um tripé de madeira
    for (const a of [90, 210, 330]) {
      const [x, y] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      for (const s of [-1, 1])
        b.qd(
          [x * w * 0.95 - y * 1.6, y * d * 0.95 + x * 1.6, 0],
          [x * w * 0.95 + y * 1.6, y * d * 0.95 - x * 1.6, 0],
          [y * 1.6, -x * 1.6, h * 0.76],
          [-y * 1.6, x * 1.6, h * 0.76],
          [x * s, y * s, 0.3],
          '#7d5236',
        );
    }
    b.ci(0, 0, h * 0.7, h * 0.82, 2, 2, K);
    b.cx(-11, 11, -9, 10, h * 0.82, h, c);
    b.cx(-9, 9, 10, 10.6, h * 0.835, h * 0.985, '#ffd9a0', 4);
    for (const s of [-1, 1]) b.cx(s * 13 - 0.6, s * 13 + 0.6, 9, 19, h * 0.83, h * 0.99, K);
    b.cx(-12, 12, 9, 18, h, h + 1, K);
  },
};
const RAIO = [
  '...xxx.',
  '..xxx..',
  '..xx...',
  '.xxx...',
  '.xxxxx.',
  '...xxx.',
  '...xx..',
  '..xx...',
  '..x....',
  '.xx....',
  '.x.....',
];
const CINE = ['xxx.xxx.x...x.xxx', 'x....x..xx..x.x..', 'x....x..x.x.x.xx.', 'x....x..x..xx.x..', 'xxx.xxx.x...x.xxx'];
/** Letreiro com os sinais </> em blocos. */
const CODIGO = [
  '...x......x.x....',
  '..x......x...x...',
  '.x.......x....x..',
  'x.......x......x.',
  '.x.....x......x..',
  '..x....x.....x...',
  '...x..x.....x....',
];
/** Xícara com vapor. */
const XICARA = [
  '..v..v..v...',
  '.v..v..v....',
  '..v..v..v...',
  '............',
  'xxxxxxxxx...',
  'x.......xxx.',
  'x.......x.x.',
  'x.......xxx.',
  '.x.....x....',
  '..xxxxx.....',
  'xxxxxxxxx...',
];
const BRACOS = [
  [1, 0, 0.3],
  [-1, 0, 0.3],
  [0, 1, 0.3],
  [0, -1, 0.3],
  [0.7, 0.7, -0.8],
  [-0.7, -0.7, -0.8],
] as const;
/** Bola feita de fatias. `alt` achata na vertical. */
function esfera(b: Pincel, x: number, y: number, z: number, r: number, cor: string, alt = 1, material = 4): void {
  const n = 10;
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (k / n - 0.5);
    const e = Math.PI * ((k + 1) / n - 0.5);
    b.ci(x, y, z + Math.sin(a) * r * alt, z + Math.sin(e) * r * alt, Math.cos(a) * r, Math.cos(e) * r, cor, material);
  }
}
