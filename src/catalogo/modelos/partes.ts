// Partes que vários modelos usam: pés, cama, sofá, portas, estante…
import type { Modelo, Pincel } from './pincel';

export const K = '#15171d';
export const INOX = '#b9bec8';
export const LOU = '#f4f5f7';
export const pes = (b: Pincel, w: number, d: number, h: number, s = 3, cor = K) => {
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      b.cx(
        x < 0 ? -w + 2 : w - 2 - s,
        x < 0 ? -w + 2 + s : w - 2,
        y < 0 ? -d + 2 : d - 2 - s,
        y < 0 ? -d + 2 + s : d - 2,
        0,
        h,
        cor,
      );
};
export const cama =
  (n: number): Modelo =>
  (b, w, d, h, c) => {
    b.cx(-w, w, -d + 5, d, 6, 28, '#6d4a34');
    b.cx(-w, w, -d, -d + 5, 0, h, '#5c3d2a');
    b.cx(-w + 1, w - 1, -d + 6, d - 1, 28, 48, '#f3f1ec');
    b.cx(-w - 0.5, w + 0.5, -d + d * 0.72, d + 0.5, 24, 51, c);
    b.cx(-w - 0.6, w + 0.6, -d + d * 0.6, -d + d * 0.74, 30, 52, '#f3f1ec');
    const g = (2 * w - 8) / n;
    for (let q = 0; q < n; q++) b.cx(-w + 7 + q * g, -w + 1 + (q + 1) * g, -d + 10, -d + 42, 48, 59, '#fbfaf7');
  };
export const sofa =
  (n: number): Modelo =>
  (b, w, d, h, c) => {
    const a = Math.min(16, w * 0.32),
      g = (2 * w - 2 * a) / n;
    pes(b, w, d, 10, 4);
    b.cx(-w, w, -d, d, 10, 30, c);
    b.cx(-w, w, -d, -d + 20, 30, h - 4, c);
    b.cx(-w, -w + a, -d, d, 30, 56, c);
    b.cx(w - a, w, -d, d, 30, 56, c);
    for (let q = 0; q < n; q++) {
      b.cx(-w + a + q * g + 1, -w + a + (q + 1) * g - 1, -d + 20, d + 1, 30, 44, c);
      b.cx(-w + a + q * g + 2, -w + a + (q + 1) * g - 2, -d + 18, -d + 32, 44, h, c);
    }
  };
export const tv = (b: Pincel, v: number, y: number, z: number, hh: number) => {
  b.cx(-v, v, y, y + 5, z, z + hh, '#0a0b10');
  b.cx(-v + 2, v - 2, y + 5, y + 5.4, z + 2, z + hh - 2, '#232a40');
};
export const mesa =
  (pc: boolean): Modelo =>
  (b, w, d, h, c) => {
    pes(b, w, d, h - 4, 4);
    b.cx(-w, w, -d, d, h - 4, h, c);
    if (pc) {
      b.cx(-28, 28, -d * 0.15, -d * 0.15 + 2, h + 9, h + 41, '#0c0d12');
      b.cx(-3, 3, -d * 0.15, -d * 0.15 + 4, h, h + 11, K);
      b.cx(-20, 20, d * 0.33, d * 0.33 + 12, h, h + 1.5, '#2b2d35');
    }
  };
export const armario =
  (n0: number, pe = 4): Modelo =>
  (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, pe, h, c);
    if (pe > 5) pes(b, w, d, pe);
    for (let q = 1; q < n0; q++) {
      const z = pe + ((h - pe) * q) / n0;
      b.cx(-w + 1, w - 1, d, d + 0.5, z, z + 1, K);
    }
  };
export const portas = (
  b: Pincel,
  w: number,
  d: number,
  z0: number,
  h: number,
  c: string,
  lar = 70,
  alca = '#c9b48a',
) => {
  b.cx(-w, w, -d, d, z0, h, c);
  const n = Math.max(1, Math.round((2 * w) / lar));
  for (let q = 1; q < n; q++)
    b.cx(-w + (2 * w * q) / n - 0.5, -w + (2 * w * q) / n + 0.5, d, d + 0.5, z0 + 3, h - 3, K);
  for (let q = 0; q < n; q++) {
    const x = -w + (2 * w * (q + (q % 2 ? 0.1 : 0.86))) / n,
      m = (z0 + h) / 2,
      a = Math.min(15, (h - z0) * 0.16);
    b.cx(x, x + 1.6, d, d + 2, m - a, m + a, alca);
  }
};
export const estante =
  (metal: boolean): Modelo =>
  (b, w, d, h, c) => {
    const n = Math.max(2, Math.round(h / 46)),
      z = (q: number) => 8 + ((h - 11) * q) / n,
      bk = ['#a34a35', '#e2d9c4', '#2f4a66', '#c89a4a', '#4d5a48', '#8b8d93'];
    for (const x of [-w, w - 3]) for (const y of [-d, d - 3]) b.cx(x, x + 3, y, y + 3, 0, h, metal ? K : c);
    for (let q = 0; q <= n; q++) b.cx(-w, w, -d, d, z(q), z(q) + 3, c);
    for (let l = 0; l < n; l++) {
      let x = -w + 6,
        q = l * 2;
      const e = l % 2 ? w * 0.3 : w * 0.75;
      while (x < e) {
        const g = 3 + ((q * 7) % 4);
        b.cx(x, x + g, -d + 6, d - 8, z(l) + 3, z(l) + 23 + ((q * 5) % 9), bk[q % 6]);
        x += g + 0.4;
        q++;
      }
      if (l % 2) b.ci(w * 0.62, 0, z(l) + 3, z(l) + 20, 6, 8, '#b9683a');
    }
  };
export const folhas = (b: Pincel, z0: number, alt: number, r: number, c: string, n = 13) => {
  for (let q = 0; q < n; q++) {
    const a = q * 2.4,
      l = r * (0.7 + (q % 4) * 0.28),
      z = z0 + alt * (0.4 + (q % 5) * 0.15),
      x = Math.cos(a),
      y = Math.sin(a),
      u = -y * r * 0.24,
      v = x * r * 0.24,
      m = z0 + (z - z0) * 0.62;
    b.qd(
      [0, 0, z0],
      [x * l * 0.55 + u, y * l * 0.55 + v, m],
      [x * l, y * l, z],
      [x * l * 0.55 - u, y * l * 0.55 - v, m],
      [x * 0.4, y * 0.4, 0.82],
      c,
      0.8 + (q % 3) * 0.2,
    );
  }
};
export const cooktop = (b: Pincel, w: number, d: number, z: number) => {
  for (const x of [-1, 1]) for (const y of [-1, 1]) b.ci(x * w * 0.46, y * d * 0.42, z, z + 2, 7, 7, '#0c0d10');
};
export const placa = (b: Pincel, w: number, d: number, h: number) => {
  b.cx(-w, w, -d, d * 0.2, 0, h, '#fbfbfb');
};
