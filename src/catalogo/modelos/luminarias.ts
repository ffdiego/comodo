import { K } from './partes';
import { spots, type Modelo } from './pincel';

export const luminarias: Record<string, Modelo> = {
  track: (b, w, d, h, c, i) => {
    b.cx(-w, w, -1.8, 1.8, h - 4, h - 0.5, c);
    for (const q of spots(i)) {
      b.cx(q - 1, q + 1, -1, 1, h - 12, h - 4, c);
      if (i.m) {
        b.ci(q, 0, h - 24, h - 10, 4, 4, c);
        b.ci(q, 0, h - 25, h - 24, 3.6, 3.6, '#ffc777', 4);
      } else {
        b.cx(q - 4, q + 4, -5, 6, h - 21, h - 9, c);
        b.cx(q - 3, q + 3, 6, 6.4, h - 20, h - 11, '#ffc777', 4);
        b.cx(q - 3, q + 3, -1, 6, h - 21.6, h - 21, '#ffc777', 4);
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
};
