// Hardware e teclados mecânicos
import { INOX, K } from './partes';
import type { Modelo, Pincel } from './pincel';

const VERDE = '#0f5a40';
const VISOR = '#7be3a0';
/** Fileiras de um teclado de 60%: largura de cada tecla, em unidades. */
const FILEIRAS = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];
/** Passa por cada tecla: posição em fração da largura e da altura, e se é das pontas. */
function teclas(f: (x0: number, x1: number, linha: number, ponta: boolean, esc: boolean) => void): void {
  FILEIRAS.forEach((l, i) => {
    let x = 0;
    l.forEach((t, k) => {
      f(x / 15, (x + t) / 15, i, k === 0 || k >= l.length - 1 || (i === 4 && k !== 3), !i && !k);
      x += t;
    });
  });
}
const TEMAS = [
  ['#2b2d35', '#e9e4d8', '#7d8086', '#d23b2c'],
  ['#efe6cd', '#f7f2e4', '#2f7f86', '#f2a33a'],
  ['#3a2f55', '#c9b8ec', '#7b5fc0', '#ffd24a'],
  ['#24342c', '#dfe6d2', '#4f7d5e', '#d98a4a'],
  ['#d9dbe2', '#ffffff', '#f0a4b4', '#5fa8d8'],
];
const led = (b: Pincel, x: number, y: number, z: number, c: string) => b.cx(x, x + 1.2, y, y + 0.3, z, z + 1, c, 4);

export const bancada: Record<string, Modelo> = {
  rckh: (b, w, d, h, c) => {
    // gabinete aberto na frente, com um equipamento por faixa
    b.cx(-w, w, -d, d - 6, 3, h, c);
    for (const s of [-1, 1]) {
      b.cx(s < 0 ? -w : w - 5, s < 0 ? -w + 5 : w, d - 6, d, 3, h, c);
      for (const y of [-d + 5, d - 5]) b.ci(s * (w - 5), y, 0, 3, 2.4, 2.4, K);
    }
    b.cx(-w, w, d - 6, d, h - 4, h, c);
    b.cx(-w, w, d - 6, d, 3, 7, c);
    const n = Math.max(3, Math.floor((h - 12) / 11));
    for (let k = 0; k < n; k++) {
      const z = 8 + k * ((h - 12) / n);
      const e = (h - 12) / n - 1.2;
      const y = d - 3;
      const tipo = k % 4;
      b.cx(-w + 5, w - 5, d - 6, y, z, z + e, tipo === 3 ? '#c9ccd4' : '#22252d');
      if (tipo === 0)
        for (let q = 0; q < 8; q++) {
          // baias de disco
          const x = -w + 7 + ((2 * w - 16) * q) / 8;
          b.cx(x, x + (2 * w - 16) / 8 - 0.8, y, y + 0.6, z + 1, z + e - 1, '#3a3e49');
          led(b, x + 1, y + 0.6, z + e - 2.6, q % 3 ? '#5fe08a' : '#5fb8ff');
        }
      else if (tipo === 1)
        for (let q = 0; q < 12; q++) {
          // switch de rede, com cabos
          const x = -w + 8 + ((2 * w - 18) * q) / 12;
          b.cx(x, x + 2.2, y, y + 0.4, z + 2, z + 4.4, '#0c0d12');
          led(b, x + 0.4, y, z + e - 2, q % 4 ? '#5fe08a' : '#ffb347');
          if (q % 3 !== 1)
            b.cx(x + 0.5, x + 1.7, y, y + 1.6, z - 4 - (q % 4), z + 3.4, ['#2f7fd1', '#ffd24a', '#d23b2c'][q % 3]!);
        }
      else {
        for (let q = 0; q < 14; q++) {
          const x = -w + 14 + ((2 * w - 24) * q) / 14;
          b.cx(x, x + 1, y, y + 0.3, z + 1.6, z + e - 1.6, '#0c0d12');
        }
        led(b, -w + 8, y, z + e / 2, '#5fb8ff');
        led(b, -w + 10.4, y, z + e / 2, '#5fe08a');
      }
    }
  },
  bent: (b, w, d, h, c) => {
    // placa-mãe deitada em um chassi aberto, com placa de vídeo em pé e ventoinhas
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        b.cx(x * (w - 1.5) - 1.5, x * (w - 1.5) + 1.5, y * (d - 1.5) - 1.5, y * (d - 1.5) + 1.5, 0, h * 0.4, c);
    b.cx(-w, w, -d, d, h * 0.08, h * 0.12, c);
    b.cx(-w * 0.8, w * 0.1, -d * 0.8, d * 0.8, h * 0.12, h * 0.32, '#1b1c21');
    b.cx(-w, w, -d, d, h * 0.38, h * 0.41, c);
    const z = h * 0.41;
    b.cx(-w * 0.9, w * 0.9, -d * 0.9, d * 0.9, z, z + 0.8, VERDE);
    b.ci(-w * 0.3, -d * 0.3, z + 0.8, z + h * 0.18, w * 0.27, w * 0.27, '#8d929d');
    b.ci(-w * 0.3, -d * 0.3, z + h * 0.18, z + h * 0.24, w * 0.3, w * 0.3, K);
    b.ci(-w * 0.3, -d * 0.3, z + h * 0.24, z + h * 0.25, w * 0.22, w * 0.22, '#ff6a3c', 4);
    for (let k = 0; k < 4; k++) {
      const x = w * (0.16 + k * 0.1);
      b.cx(x, x + 1, -d * 0.8, d * 0.1, z + 0.8, z + h * 0.13, k % 2 ? '#d23b2c' : '#2b2d35');
      b.cx(
        x,
        x + 1,
        -d * 0.8,
        d * 0.1,
        z + h * 0.13,
        z + h * 0.15,
        ['#ff5f8a', '#ffd24a', '#5fe08a', '#5fb8ff'][k]!,
        4,
      );
    }
    b.cx(-w * 0.86, w * 0.7, d * 0.38, d * 0.62, z + 1.5, h, '#22252d');
    for (const s of [-0.5, 0.36]) {
      b.cx(s * w - w * 0.26, s * w + w * 0.26, d * 0.62, d * 0.65, z + h * 0.12, h - 2, '#3a3e49');
      b.cx(s * w - w * 0.1, s * w + w * 0.1, d * 0.65, d * 0.68, z + h * 0.22, h * 0.86, '#0c0d12');
    }
    b.cx(-w * 0.86, w * 0.7, d * 0.62, d * 0.66, h - 1.8, h - 1, '#5fb8ff', 4);
    b.cx(w * 0.5, w * 0.82, -d * 0.7, -d * 0.3, z + 0.8, z + 3, '#c9ccd4');
  },
  osci: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 1, h - 2, c);
    b.cx(-w * 0.5, w * 0.5, -1.5, 1.5, h - 2, h, K);
    b.cx(-w + 1.5, w * 0.26, d - 1, d - 0.6, h * 0.2, h - 4, '#0d2a22');
    // onda na tela
    const n = 22;
    for (let k = 0; k < n; k++) {
      const x = -w + 2.5 + ((w * 1.26 - 4) * k) / n;
      const z = h * 0.52 + Math.sin(k * 0.72) * h * 0.18;
      b.cx(x, x + 1, d - 0.6, d - 0.4, z, z + 1, VISOR, 4);
    }
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++) {
        const [x, z] = [w * (0.46 + i * 0.32), h * (0.3 + j * 0.2)];
        b.cx(x - 1.3, x + 1.3, d - 1, d + 0.6, z, z + 2.6, ['#ffd24a', '#5fb8ff', '#efe6cd'][j]!);
      }
    for (const x of [-0.6, -0.2, 0.5]) b.cx(x * w - 1, x * w + 1, d - 1, d + 0.8, h * 0.08, h * 0.08 + 2, INOX);
  },
  sold: (b, w, d, h, c) => {
    b.cx(-w, 0, -d, d - 1, 0, h * 0.62, c);
    b.cx(-w + 1.5, -1.5, d - 1, d - 0.6, h * 0.3, h * 0.54, '#241a10');
    b.cx(-w + 3, -3, d - 0.6, d - 0.4, h * 0.36, h * 0.48, '#ff8a3c', 4);
    b.cx(-w * 0.6, -w * 0.4, d - 1, d + 0.6, h * 0.08, h * 0.22, INOX);
    b.ci(w * 0.55, 0, 0, 2, w * 0.4, w * 0.4, K);
    b.ci(w * 0.55, 0, 2, h * 0.6, w * 0.12, w * 0.22, INOX);
    b.ci(w * 0.55, 0, h * 0.6, h, w * 0.1, w * 0.14, '#2f7fd1');
    b.ci(w * 0.55, d * 0.7, 0, 3, w * 0.2, w * 0.24, '#c9a24b');
  },
  tecm: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.45, '#efe6cd');
    b.cx(-w + 0.8, w - 0.8, -d + 0.8, d - 0.8, h * 0.45, h * 0.5, K);
    const [L, P] = [2 * w - 1.8, (2 * d - 1.8) / 5];
    teclas((x0, x1, i, ponta, esc) => {
      const y = -d + 0.9 + i * P;
      const cor = esc ? '#ffd24a' : ponta ? c : '#fbf7ea';
      b.cx(
        -w + 0.9 + x0 * L + 0.15,
        -w + 0.9 + x1 * L - 0.15,
        y + 0.15,
        y + P - 0.15,
        h * 0.5,
        h * (1 - i * 0.05),
        cor,
      );
    });
  },
  tecp: (b, w, d, h, c) => {
    // um teclado por suporte, de frente para o quarto
    const n = Math.max(1, Math.round(h / 22));
    for (const s of [-1, 1]) b.cx(s * w * 0.7 - 1, s * w * 0.7 + 1, -d, -d + 1.5, 0, h, c);
    for (let k = 0; k < n; k++) {
      const z = (h * k) / n + 2;
      const e = Math.min(15, h / n - 4);
      const [base, tecla, ponta, realce] = TEMAS[k % TEMAS.length]!;
      const y = d * 0.2;
      for (const s of [-1, 1]) b.cx(s * w * 0.7 - 2, s * w * 0.7 + 2, -d, d, z - 1.5, z, c);
      b.cx(-w, w, -d + 1.5, y, z, z + e, base!);
      teclas((x0, x1, i, p, esc) => {
        const L = 2 * w - 2;
        const t = z + e - 1 - (i * (e - 2)) / 5;
        b.cx(
          -w + 1 + x0 * L + 0.15,
          -w + 1 + x1 * L - 0.15,
          y,
          y + 1.4,
          t - (e - 2) / 5 + 0.15,
          t - 0.15,
          esc ? realce! : p ? ponta! : tecla!,
        );
      });
    }
  },
  escp: (b, w, d, h, c) => {
    // tecla gigante: corpo afunilado e topo claro com a legenda
    const P = (k: number, topo: number): [number, number, number] => {
      const e = topo ? 0.8 : 1;
      return [(k === 1 || k === 2 ? w : -w) * e, (k > 1 ? d : -d) * e, topo ? h * 0.94 : 0];
    };
    for (const [k, n] of [
      [0, [0, -1, 0.2]],
      [1, [1, 0, 0.2]],
      [2, [0, 1, 0.2]],
      [3, [-1, 0, 0.2]],
    ] as [number, [number, number, number]][])
      b.qd(P(k, 0), P((k + 1) % 4, 0), P((k + 1) % 4, 1), P(k, 1), n, c);
    b.cx(-w * 0.8, w * 0.8, -d * 0.8, d * 0.8, h * 0.93, h * 0.95, c);
    b.cx(-w * 0.76, w * 0.76, -d * 0.76, d * 0.76, h * 0.94, h, c);
    const E = ['xxx', 'x..', 'xx.', 'x..', 'xxx'];
    const S = ['xxx', 'x..', 'xxx', '..x', 'xxx'];
    const C = ['xxx', 'x..', 'x..', 'x..', 'xxx'];
    const u = (w * 1.2) / 11;
    [E, S, C].forEach((l, q) =>
      l.forEach((f, i) =>
        [...f].forEach((t, j) => {
          if (t === 'x') {
            const [x, y] = [-w * 0.6 + (q * 4 + j) * u, -d * 0.5 + i * u];
            b.cx(x, x + u, y, y + u, h, h + 0.3, '#fff3e6');
          }
        }),
      ),
    );
  },
  swit: (b, w, d, h) => {
    const n = Math.max(1, Math.round((2 * w) / 10));
    const L = ['#d23b2c', '#8a5a34', '#2f7fd1', '#ffd24a', '#3e9a62'];
    for (let k = 0; k < n; k++) {
      const x = -w + (2 * w * (k + 0.5)) / n;
      const r = Math.min(d, w / n) * 0.9;
      b.ci(x, 0, 0, h * 0.62, r, r, '#e6ecef');
      b.ci(x, 0, h * 0.62, h * 0.66, r * 0.9, r * 0.9, L[k % 5]!);
      b.ci(x, 0, h * 0.12, h * 0.6, r * 1.02, r * 1.02, L[k % 5]!);
      b.ci(x, 0, h * 0.74, h, r * 0.96, r * 0.96, '#3a3e49');
      b.ci(x, 0, h * 0.66, h * 0.74, r, r, '#e6ecef');
    }
  },
};
