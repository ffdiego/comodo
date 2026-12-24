import { INOX, K } from './partes';
import type { Modelo, Pincel } from './pincel';

const BRACO = '#c79a62';
/** Guitarra em pé, de frente, com o corpo em pontas. z = parte de baixo do corpo. */
function guitarra(b: Pincel, y: number, z: number, alt: number, c: string): void {
  const u = alt / 100;
  const P = (x: number, k: number, dy: number): [number, number, number] => [x * u, y + dy, z + k * u];
  const e = 2.2 * u;
  // corpo: quatro pontas que saem do meio, na frente, atrás e na borda
  const raia: [number, number][] = [
    [0, 12],
    [-19, 0],
    [-9, 18],
    [-17, 42],
    [-4, 32],
    [4, 32],
    [13, 38],
    [9, 18],
    [19, 4],
  ];
  const meio: [number, number] = [0, 21];
  raia.forEach((p, k) => {
    const q = raia[(k + 1) % raia.length]!;
    b.qd(P(...meio, e), P(...p, e), P(...q, e), P(...meio, e), [0, 1, 0], c);
    b.qd(P(...meio, -e), P(...p, -e), P(...q, -e), P(...meio, -e), [0, -1, 0], c, 0.7);
    const [nx, nz] = [q[1] - p[1], p[0] - q[0]];
    const l = Math.hypot(nx, nz) || 1;
    b.qd(P(...p, -e), P(...q, -e), P(...q, e), P(...p, e), [-nx / l, 0, -nz / l], '#e8e6e0');
  });
  // captadores, ponte e botões
  for (const k of [16, 25]) b.cx(-4 * u, 4 * u, y + e, y + e + 0.7, z + k * u, z + (k + 3.4) * u, K);
  b.cx(-4.4 * u, 4.4 * u, y + e, y + e + 1, z + 10 * u, z + 12 * u, INOX);
  for (const [x, k] of [
    [9.5, 9],
    [13, 6.5],
  ] as const)
    b.cx((x - 1) * u, (x + 1) * u, y + e, y + e + 1, z + (k - 1) * u, z + (k + 1) * u, INOX);
  // braço, trastes, cordas e mão
  b.cx(-2.5 * u, 2.5 * u, y - 0.4, y + e + 0.6, z + 29 * u, z + 85 * u, BRACO);
  b.cx(-2.3 * u, 2.3 * u, y + e + 0.6, y + e + 0.9, z + 29 * u, z + 85 * u, '#2a1b14');
  for (let k = 0; k < 10; k++) {
    const v = z + (84 - 52 * (1 - Math.pow(0.84, k + 1))) * u;
    b.cx(-2.3 * u, 2.3 * u, y + e + 0.9, y + e + 1.1, v, v + 0.5, INOX);
  }
  b.cx(-1.2 * u, -0.9 * u, y + e + 1.1, y + e + 1.3, z + 11 * u, z + 86 * u, '#dfe3ea');
  b.cx(0.9 * u, 1.2 * u, y + e + 1.1, y + e + 1.3, z + 11 * u, z + 86 * u, '#dfe3ea');
  b.qd(P(-2.6, 85, e), P(3, 85, e), P(6.4, 100, e), P(-3.4, 95, e), [0, 1, 0], c);
  b.qd(P(-2.6, 85, -0.4), P(3, 85, -0.4), P(6.4, 100, -0.4), P(-3.4, 95, -0.4), [0, -1, 0], c, 0.7);
  for (let k = 0; k < 3; k++)
    b.cx((-5 - k * 0.2) * u, (-3 - k * 0.2) * u, y, y + 1.4, z + (87 + k * 3) * u, z + (88.4 + k * 3) * u, INOX);
}
const disco = (b: Pincel, x: number, y: number, z: number, r: number) => {
  b.ci(x, y, z, z + 0.5, r, r, '#101116', 0, 1, 28);
  b.ci(x, y, z + 0.5, z + 0.7, r * 0.34, r * 0.34, '#c43b2c', 0, 1, 20);
};

export const musica: Record<string, Modelo> = {
  guit: (b, w, d, h, c) => {
    // suporte de chão: três pés, coluna, berço embaixo e gancho no braço
    for (const s of [-1, 1]) {
      b.qd(
        [0, -d * 0.2, 12],
        [s * 2, -d * 0.2, 12],
        [s * w * 0.9, d * 0.9, 0.5],
        [s * w * 0.8, d * 0.9, 0.5],
        [0, 0, 1],
        K,
      );
      b.cx(s * w * 0.85 - 1.6, s * w * 0.85 + 1.6, d * 0.9 - 3, d * 0.9, 0, 3, K);
      b.cx(s * 9 - 1.4, s * 9 + 1.4, -d * 0.2, d * 0.55, 15, 18, K);
      b.cx(s * 9 - 1.4, s * 9 + 1.4, d * 0.45, d * 0.55, 18, 22, '#ffd24a');
    }
    b.cx(-1.6, 1.6, -d * 0.95, -d * 0.2, 0, 2.6, K);
    b.cx(-1.4, 1.4, -d * 0.28, -d * 0.28 + 2.6, 2, h * 0.7, K);
    b.cx(-10, 10, -d * 0.2 - 1.4, -d * 0.2 + 1.4, 15, 18, K);
    for (const s of [-1, 1]) b.cx(s * 4 - 1, s * 4 + 1, -d * 0.28, d * 0.36, h * 0.69, h * 0.69 + 2, K);
    guitarra(b, d * 0.1, 17, h - 17, c);
  },
  guitp: (b, w, d, h, c) => {
    b.cx(-5, 5, -d, -d + 1.6, h * 0.78, h * 0.9, '#5c3d2a');
    for (const s of [-1, 1]) b.cx(s * 3.6 - 0.8, s * 3.6 + 0.8, -d + 1.6, d * 0.7, h * 0.83, h * 0.83 + 1.6, K);
    guitarra(b, 0, 0, h, c);
  },
  amp: (b, w, d, h, c) => {
    for (const x of [-0.8, 0.8]) for (const y of [-0.7, 0.7]) b.cx(x * w - 2, x * w + 2, y * d - 2, y * d + 2, 0, 2, K);
    b.cx(-w, w, -d, d - 1.5, 2, h - 2, c);
    b.cx(-w, w, d - 1.5, d, 2, 5, c);
    b.cx(-w, w, d - 1.5, d, h - 5, h - 2, c);
    for (const s of [-1, 1]) b.cx(s < 0 ? -w : w - 3, s < 0 ? -w + 3 : w, d - 1.5, d, 2, h - 2, c);
    // tela, painel de botões e luz acesa
    b.cx(-w + 3, w - 3, d - 1.5, d - 0.8, 5, h * 0.76, '#3a3b41');
    for (let k = 0; k < 9; k++) {
      const z = 6 + ((h * 0.76 - 8) * k) / 9;
      b.cx(-w + 3, w - 3, d - 0.8, d - 0.6, z, z + 0.6, '#57585f');
    }
    b.cx(-w + 3, w - 3, d - 1.5, d - 0.6, h * 0.77, h - 5, '#c9a24b');
    const n = Math.max(4, Math.round(w / 4.5));
    for (let k = 0; k < n; k++) {
      const x = -w + 7 + ((2 * w - 20) * k) / (n - 1);
      b.cx(x - 1.1, x + 1.1, d - 0.6, d + 0.8, h * 0.83, h * 0.83 + 2.4, K);
    }
    b.cx(w - 8, w - 6, d - 0.6, d + 0.3, h * 0.83, h * 0.83 + 2, '#ff4a34', 4);
    b.cx(-9, 9, -2, 2, h - 2, h, K);
  },
  vitr: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 1, h * 0.8, c);
    disco(b, -w * 0.18, 0, h * 0.8, Math.min(w * 0.72, d * 0.86));
    b.ci(w * 0.74, -d * 0.6, h * 0.8, h, 2.4, 2.4, INOX);
    b.qd(
      [w * 0.74 - 1, -d * 0.6, h],
      [w * 0.74 + 1, -d * 0.6, h],
      [w * 0.3 + 1, d * 0.34, h * 0.92],
      [w * 0.3 - 1, d * 0.34, h * 0.92],
      [0, 0, 1],
      INOX,
    );
    b.ci(w * 0.76, d * 0.62, h * 0.8, h * 0.9, 1.8, 1.8, K);
  },
  lps: (b, w, d, h, c) => {
    // caixote com discos em pé
    b.cx(-w, w, -d, d, 0, 2, c);
    b.cx(-w, w, -d, -d + 1.5, 2, h * 0.74, c);
    b.cx(-w, w, d - 1.5, d, 2, h * 0.5, c);
    for (const s of [-1, 1]) b.cx(s < 0 ? -w : w - 1.5, s < 0 ? -w + 1.5 : w, -d, d, 2, h * 0.74, c);
    const capas = ['#a02c22', '#1d1f26', '#d9a23a', '#2f4a66', '#e2d9c4', '#4d5a48', '#7a3f8a'];
    const n = Math.max(4, Math.floor((2 * d - 5) / 1.7));
    for (let k = 0; k < n; k++) {
      const y = -d + 2 + k * 1.7;
      b.cx(-w + 2.5, w - 2.5, y, y + 1.1, 2, h - ((k * 5) % 4), capas[k % capas.length]!);
    }
  },
};
