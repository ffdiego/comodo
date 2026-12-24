import { INOX, K, pes } from './partes';
import type { Modelo } from './pincel';

/** Peças que economizam espaço: carrinho, arara, rede, bicicleta na parede, painel de ferramentas. */
export const extras: Record<string, Modelo> = {
  carr: (b, w, d, h, c) => {
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        b.ci(x * (w - 3), y * (d - 3), 0, 5, 2.4, 2.4, K, 0, 1, 10);
        b.cx(x * (w - 3) - 1, x * (w - 3) + 1, y * (d - 3) - 1, y * (d - 3) + 1, 5, h, K);
      }
    for (const z of [12, h * 0.52, h - 3]) b.cx(-w, w, -d, d, z, z + 3, c);
    for (let k = 0; k < 4; k++) {
      const x = -w + 9 + (k * (2 * w - 18)) / 3;
      const cor = ['#2f5a3c', '#7a2a22', '#c89a4a', '#2f4a66'][k]!;
      b.ci(x, 0, h * 0.52 + 3, h * 0.52 + 16, 3.4, 3.4, cor, 0, 1, 12);
      b.ci(x, 0, h * 0.52 + 16, h * 0.52 + 23, 3, 1.2, cor, 0, 1, 12);
    }
    b.cx(w, w + 2.5, -d + 4, d - 4, h - 1, h + 1, K);
  },
  arara: (b, w, d, h, c) => {
    for (const s of [-1, 1]) {
      b.cx(s * (w - 2) - 1.2, s * (w - 2) + 1.2, -d, d, 0, 3, K);
      b.cx(s * (w - 2) - 1.2, s * (w - 2) + 1.2, -1.2, 1.2, 3, h, K);
    }
    b.cx(-w, w, -1.2, 1.2, h - 2.4, h, K);
    b.cx(-w + 2, w - 2, -d + 2, d - 2, 14, 17, c);
    const roupa = ['#25262b', '#3d5a86', '#a34a35', '#e2d9c4', '#4d5a48', '#25262b', '#7d8086'];
    const n = Math.max(3, Math.round((2 * w - 20) / 9));
    for (let k = 0; k < n; k++) {
      const x = -w + 10 + ((2 * w - 20) * (k + 0.5)) / n;
      b.cx(x - 0.3, x + 0.3, -0.3, 0.3, h - 9, h - 2, INOX);
      b.cx(x - 1.8, x + 1.8, -d * 0.86, d * 0.86, h - 78 + ((k * 13) % 26), h - 9, roupa[k % roupa.length]!);
    }
    for (const x of [-0.4, 0.25])
      for (const s of [-1, 1]) b.cx(x * w + s * 5 - 4, x * w + s * 5 + 4, -8, 16, 17, 25, '#ece8e1');
  },
  rede: (b, w, d, h, c) => {
    // presa em dois ganchos, com o pano em curva
    const n = 14;
    const z = (t: number) => h * 0.22 + (h - 3 - h * 0.22) * Math.pow(Math.abs(t), 2.2);
    const l = (t: number) => d * (1 - 0.86 * Math.pow(Math.abs(t), 3));
    for (let k = 0; k < n; k++) {
      const [a, e] = [-0.86 + (1.72 * k) / n, -0.86 + (1.72 * (k + 1)) / n];
      const cor = k % 3 === 1 ? '#e9dcc6' : c;
      for (const s of [-1, 1])
        b.qd(
          [a * w, 0, z(a)],
          [e * w, 0, z(e)],
          [e * w, s * l(e), z(e) + 13],
          [a * w, s * l(a), z(a) + 13],
          [0, -s * 0.35, 0.94],
          cor,
        );
    }
    for (const s of [-1, 1]) {
      for (const y of [-0.3, 0, 0.3])
        b.qd(
          [s * w * 0.86, y * d, z(0.86) + 4],
          [s * w * 0.86, y * d + 0.8, z(0.86) + 4],
          [s * w, 0.4, h - 2],
          [s * w, 0, h - 2],
          [0, 0, 1],
          '#e9dcc6',
        );
      b.cx(s * w - 1.5, s * w + 1.5, -2.5, 2.5, h - 5, h, K);
    }
  },
  bici: (b, w, d, h, c) => {
    const r = h * 0.33;
    const aro = (x: number) => {
      const n = 24;
      for (let k = 0; k < n; k++) {
        const [s, e] = [(k / n) * 2 * Math.PI, ((k + 1) / n) * 2 * Math.PI];
        const p = (t: number, q: number, y: number): [number, number, number] => [
          x + Math.cos(t) * q,
          y,
          r + Math.sin(t) * q,
        ];
        b.qd(p(s, r, 1.5), p(e, r, 1.5), p(e, r - 3, 1.5), p(s, r - 3, 1.5), [0, 1, 0], K);
        b.qd(p(s, r, -1.5), p(e, r, -1.5), p(e, r, 1.5), p(s, r, 1.5), [Math.cos(s), 0, Math.sin(s)], K);
      }
      b.cx(x - 1.5, x + 1.5, -2, 2, r - 1.5, r + 1.5, INOX);
    };
    const [t, f] = [-w + r, w - r];
    aro(t);
    aro(f);
    const tubo = (x0: number, z0: number, x1: number, z1: number, cor = c, e = 1.6) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      const [nx, nz] = [(-(z1 - z0) / L) * e, ((x1 - x0) / L) * e];
      for (const y of [1.6, -1.6])
        b.qd(
          [x0 - nx, y, z0 - nz],
          [x1 - nx, y, z1 - nz],
          [x1 + nx, y, z1 + nz],
          [x0 + nx, y, z0 + nz],
          [0, Math.sign(y), 0],
          cor,
        );
      b.qd(
        [x0 + nx, -1.6, z0 + nz],
        [x1 + nx, -1.6, z1 + nz],
        [x1 + nx, 1.6, z1 + nz],
        [x0 + nx, 1.6, z0 + nz],
        [nx / e, 0, nz / e],
        cor,
      );
    };
    const [m, s, g]: [number, number][] = [
      [-w * 0.06, r * 0.9],
      [-w * 0.2, h * 0.76],
      [w * 0.36, h * 0.8],
    ];
    tubo(t, r, ...m);
    tubo(t, r, ...s);
    tubo(...m, ...s);
    tubo(...m, ...g);
    tubo(...s, ...g);
    tubo(...g, f, r);
    tubo(...s, s[0] - 2, h * 0.88, K, 1.2);
    b.cx(s[0] - 12, s[0] + 8, -5, 5, h * 0.88, h * 0.92, K);
    tubo(...g, g[0] - 2, h * 0.96, K, 1.2);
    b.cx(g[0] - 4, g[0] + 1, -d + 2, d - 2, h * 0.96, h, K);
    b.ci(m[0], 0, m[1] - 5, m[1] + 5, 1.4, 1.4, INOX);
    // gancho na parede
    b.cx(-3, 3, -d, -1, h * 0.8, h * 0.84, K);
  },
  pegb: (b, w, d, h, c) => {
    b.cx(-w, w, -d, -d + 1.5, 0, h, c);
    for (let x = -w + 6; x < w - 3; x += 8)
      for (let z = 6; z < h - 3; z += 8) b.cx(x - 0.5, x + 0.5, -d + 1.5, -d + 1.6, z - 0.5, z + 0.5, K);
    // fones, cabos, prateleirinha e ferramentas
    b.cx(-w * 0.9, -w * 0.2, -d + 1.5, d, h * 0.2, h * 0.2 + 1.5, '#7d5236');
    for (let k = 0; k < 4; k++)
      b.ci(
        -w * 0.8 + k * w * 0.17,
        0,
        h * 0.2 + 1.5,
        h * 0.36,
        2.2,
        2.2,
        ['#ffd24a', '#3f6fb5', '#c43b2c', '#f2efe6'][k]!,
        0,
        1,
        10,
      );
    b.cx(-w * 0.7, -w * 0.32, -d + 2, -d + 4, h * 0.76, h * 0.8, K);
    for (const x of [-0.7, -0.32]) b.cx(x * w - 2.5, x * w + 2.5, -d + 1.8, d, h * 0.56, h * 0.74, K);
    for (let k = 0; k < 3; k++) {
      const x = w * (0.16 + k * 0.28);
      b.cx(x - 1, x + 1, -d + 1.8, -d + 3, h * 0.4, h * 0.62, INOX);
      b.cx(x - 1.6, x + 1.6, -d + 1.8, -d + 4, h * 0.62, h * 0.84, ['#c43b2c', '#ffd24a', '#3f6fb5'][k]!);
    }
  },
  barm: (b, w, d, h, c) => {
    // tampo dobrável preso na parede, com mão-francesa
    b.cx(-w, w, -d, d, h - 3, h, c);
    b.cx(-w, w, -d, -d + 2, h - 14, h - 3, c);
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        b.qd(
          [s * w * 0.75 + e, -d + 1, h - 26],
          [s * w * 0.75 + e, -d + 4, h - 26],
          [s * w * 0.75 + e, d - 6, h - 3],
          [s * w * 0.75 + e, d - 9, h - 3],
          [e, 0, 0],
          K,
        );
  },
  escd: (b, w, d, h, c) => {
    // estante escada, encostada na parede
    for (const s of [-1, 1]) {
      const x = s * (w - 1.5);
      for (const e of [-1.5, 1.5])
        b.qd([x + e, d - 3, 0], [x + e, d, 0], [x + e, -d + 3, h], [x + e, -d, h], [Math.sign(e), 0, 0], c);
      b.qd([x - 1.5, d, 0], [x + 1.5, d, 0], [x + 1.5, -d + 3, h], [x - 1.5, -d + 3, h], [0, 1, 0.1], c);
    }
    for (let k = 0; k < 4; k++) {
      const t = 0.14 + k * 0.24;
      const f = d - 2 * d * t;
      b.cx(-w + 2, w - 2, -d, f, h * t, h * t + 2.4, c);
      const cor = ['#a34a35', '#2f4a66', '#c89a4a', '#4d5a48'];
      if (k % 2)
        for (let q = 0; q < 5; q++)
          b.cx(
            -w * 0.7 + q * 4,
            -w * 0.7 + q * 4 + 3.4,
            -d + 1,
            Math.min(f, -d + 13),
            h * t + 2.4,
            h * t + 19 + ((q * 5) % 6),
            cor[(q + k) % 4]!,
          );
      else
        b.ci(
          w * 0.35,
          (-d + f) / 2,
          h * t + 2.4,
          h * t + 14,
          Math.min(4, (f + d) / 3),
          Math.min(6, (f + d) / 2.4),
          '#b9683a',
          0,
          1,
          12,
        );
    }
  },
  sapa: (b, w, d, h, c) => {
    pes(b, w, d, h, 2.5);
    for (let k = 0; k < 3; k++) {
      const z = 10 + ((h - 13) * k) / 2;
      b.cx(-w, w, -d, d, z, z + 2.5, c);
      if (k < 2)
        for (let q = 0; q * 24 + 20 < 2 * w; q++)
          for (const s of [0, 9])
            b.cx(
              -w + 5 + q * 24 + s,
              -w + 12.5 + q * 24 + s,
              -d + 2,
              d - 2,
              z + 2.5,
              z + 11,
              ['#1d1f26', '#ece8e1', '#a34a35'][(q + k) % 3]!,
            );
    }
  },
};
