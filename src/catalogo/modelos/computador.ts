import { K } from './partes';
import type { Modelo, Pincel } from './pincel';

const TELA = '#2b3a63';
/** Tela fina com a imagem virada para a frente. z = parte de baixo. */
const tela = (b: Pincel, x: number, w: number, y: number, z: number, h: number) => {
  b.cx(x - w, x + w, y, y + 3, z, z + h, '#0c0d12');
  b.cx(x - w + 0.7, x + w - 0.7, y + 3, y + 3.3, z + 1.6, z + h - 0.7, TELA);
};

export const computador: Record<string, Modelo> = {
  gabg: (b, w, d, h, c) => {
    for (const x of [-1, 1]) b.cx(x < 0 ? -w + 1 : w - 4, x < 0 ? -w + 4 : w - 1, -d + 3, d - 3, 0, 2, K);
    b.cx(-w, w, -d, d, 2, h, c);
    // lateral de vidro escuro, com a placa e a memória aparecendo
    b.cx(w, w + 0.2, -d + 3, d - 4, 11, h - 3, '#1b2030');
    b.cx(w + 0.2, w + 0.5, -d + 7, d - 14, h * 0.42, h * 0.5, '#8a93a8');
    b.cx(w + 0.2, w + 0.5, -d + 14, -d + 18, h * 0.6, h * 0.84, '#7fb2ff', 4);
    // três ventoinhas na frente
    const r = Math.min(w * 0.72, (h - 8) / 6.6);
    for (let k = 0; k < 3; k++) {
      const z = 5 + r + ((h - 10 - 2 * r) * k) / 2;
      for (const [m, cor, mat] of [
        [1, '#7fb2ff', 4],
        [0.86, '#12141b', 0],
      ] as const)
        disco(b, d + (m === 1 ? 0.2 : 0.4), z, r * m, cor, mat);
    }
    b.cx(-w + 3, -w + 5, d - 6, d - 4, h, h + 0.4, '#8a93a8');
  },
  mon24: (b, w, d, h) => {
    b.cx(-w * 0.42, w * 0.42, -d, d, 0, 1.2, K);
    b.cx(-2.5, 2.5, -d * 0.6, -d * 0.6 + 2.5, 1.2, h * 0.75, K);
    tela(b, 0, w, -d * 0.6 + 2.5, h * 0.28, h * 0.72);
  },
  mon242: (b, w, d, h) => {
    // garra na borda da mesa, coluna e um braço para cada tela
    b.cx(-5, 5, -d, -d + 9, 0, 2, K);
    b.ci(0, -d + 4, 2, h * 0.68, 1.7, 1.7, '#8a93a8');
    b.cx(-w * 0.52, w * 0.52, -d + 5, -d + 8, h * 0.62, h * 0.62 + 3, K);
    for (const s of [-1, 1]) {
      b.cx(s * w * 0.5 - 4, s * w * 0.5 + 4, -d + 8, -d + 11, h * 0.52, h * 0.76, K);
      tela(b, s * w * 0.5, w * 0.495, -d + 11, h * 0.32, h * 0.68);
    }
  },
  tecl: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.55, c);
    const n = Math.max(6, Math.round(w / 1.5));
    for (let l = 0; l < 5; l++)
      for (let k = 0; k < n; k++) {
        if (l === 4 && k > n * 0.28 && k < n * 0.62) continue; // barra de espaço
        const x = -w + 0.7 + ((2 * w - 1.4) * k) / n;
        const y = -d + 0.7 + ((2 * d - 1.4) * l) / 5;
        b.cx(x + 0.12, x + (2 * w - 1.4) / n - 0.12, y + 0.12, y + (2 * d - 1.4) / 5 - 0.12, h * 0.55, h, '#454a58');
      }
    b.cx(-w * 0.42, w * 0.22, d - 0.7 - (2 * d - 1.4) / 5, d - 0.9, h * 0.55, h, '#454a58');
  },
  mouse: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 0.4, c);
    const x = w * 0.62;
    const mouse = (z0: number, z1: number, m: number, cor: string) =>
      b.ci(x, d * 0.1, z0, z1, 3.4 * m, 3.4 * m * 0.94, cor, 0, 1.75, 20);
    mouse(0.4, h * 0.6, 1, '#23262f');
    mouse(h * 0.6, h, 0.84, '#2f333e');
    b.cx(x - 0.4, x + 0.4, d * 0.1 - 4, d * 0.1 - 2, h, h + 0.3, '#8a93a8');
  },
  rote: (b, w, d, h, c) => {
    const a = Math.min(4, h * 0.3);
    b.cx(-w, w, -d, d, 0.5, a, c);
    for (const x of [-0.9, -0.32, 0.32, 0.9]) b.cx(x * w - 0.6, x * w + 0.6, -d, -d + 1.2, a - 1, h, c);
    for (let k = 0; k < 5; k++) b.cx(-4 + k * 2, -3.4 + k * 2, d, d + 0.15, a * 0.5, a * 0.5 + 0.5, '#6fe39a', 4);
  },
  minipc: (b, w, d, h, c) => {
    b.cx(-w + 0.6, w - 0.6, -d + 0.6, d - 0.6, 0, 0.5, K);
    b.cx(-w, w, -d, d, 0.5, h, c);
    b.cx(-w + 1.5, -w + 3, d, d + 0.15, h * 0.5, h * 0.5 + 0.7, '#0c0d12');
    b.cx(-w + 4, -w + 5.5, d, d + 0.15, h * 0.5, h * 0.5 + 0.7, '#0c0d12');
    b.cx(w - 2.6, w - 1.6, d, d + 0.15, h * 0.45, h * 0.45 + 1, '#7fb2ff', 4);
  },
  sbar: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0.6, h, c);
    b.cx(-w + 1, w - 1, d, d + 0.2, 1.2, h - 0.8, '#3a3e4a');
    b.cx(w - 6, w - 4, d + 0.2, d + 0.3, h * 0.45, h * 0.45 + 0.5, '#f4f5f7', 4);
  },
  subw: (b, w, d, h, c) => {
    for (const x of [-1, 1]) for (const y of [-1, 1]) b.ci(x * (w - 4), y * (d - 4), 0, 2.5, 1.6, 1.6, K);
    b.cx(-w, w, -d, d, 2.5, h, c);
    const r = Math.min(w, h / 2) * 0.72;
    const z = 2.5 + (h - 2.5) * 0.52;
    disco(b, d + 0.2, z, r, '#4a4f5e', 0);
    disco(b, d + 0.4, z, r * 0.86, '#1b1d25', 0);
    disco(b, d + 0.6, z, r * 0.3, '#4a4f5e', 0);
  },
};
/** Disco virado para a frente. */
function disco(b: Pincel, y: number, z: number, r: number, cor: string, material: number): void {
  const n = 14;
  for (let k = 0; k < n; k++) {
    const t = -1 + (2 * k) / n;
    const u = -1 + (2 * (k + 1)) / n;
    const m = Math.sqrt(1 - ((t + u) / 2) ** 2) * r;
    b.cx(-m, m, y - 0.2, y, z + t * r, z + u * r, cor, material);
  }
}
