// Objetos de quem gosta muito de um assunto: espaço, engenharia, mapas, livros, skate, heróis…
import { INOX, K } from './partes';
import type { Modelo, Pincel } from './pincel';

const LATAO = '#c9a24b';
const MOGNO = '#6d3f28';
const LIVROS = ['#a34a35', '#e2d9c4', '#2f4a66', '#c89a4a', '#4d5a48', '#7a2130'];

/** Bola feita de fatias. `pintar` escolhe a cor de cada fatia. */
export function bola(b: Pincel, x: number, y: number, z: number, r: number, c: string, n = 8, pintar?: string[]): void {
  const raio = (k: number) => r * Math.sin((Math.PI * k) / n);
  const alt = (k: number) => z - r * Math.cos((Math.PI * k) / n);
  for (let k = 0; k < n; k++)
    b.ci(x, y, alt(k), alt(k + 1), raio(k), raio(k + 1), pintar?.[k % pintar.length] ?? c, 0, 1, 20);
}
/** Terras em um mapa de 24 por 12: cada x é um pedaço de 15 graus. */
const TERRAS = [
  '........................',
  '..xxxx.xx....xxxxxxxxxx.',
  '.xxxxxx.x..xxxxxxxxxxxx.',
  '...xxxx....xxxxxxxxxxx..',
  '....xx.....xxxx.xxxxx...',
  '.....xx....xxxxx.x.xx...',
  '......xxx...xxxx....xx..',
  '......xxx....xx......x..',
  '......xx.....xx.....xxx.',
  '......x.............xx..',
  '........................',
  'xxxxxxxxxxxxxxxxxxxxxxxx',
];
function planeta(b: Pincel, z: number, r: number): void {
  const P = (i: number, j: number): [number, number, number] => {
    const [f, t] = [(i * Math.PI) / 12, (-j * Math.PI) / 12];
    return [r * Math.sin(f) * Math.cos(t), r * Math.sin(f) * Math.sin(t), z + r * Math.cos(f)];
  };
  TERRAS.forEach((l, i) =>
    [...l].forEach((q, j) => {
      const [x, y, k] = P(i + 0.5, j + 0.5);
      const cor = q !== 'x' ? '#5f93a8' : i === 11 ? '#eef0ec' : i < 3 ? '#a8b07a' : '#d0b56c';
      b.qd(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), [x / r, y / r, (k - z) / r], cor);
    }),
  );
}
/** Barra inclinada entre dois pontos no plano da frente, com espessura e. */
function barra(b: Pincel, [x0, z0]: number[], [x1, z1]: number[], y0: number, y1: number, e: number, c: string): void {
  const l = Math.hypot(x1! - x0!, z1! - z0!) || 1;
  const nx = (-(z1! - z0!) / l) * e;
  const nz = ((x1! - x0!) / l) * e;
  const P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  for (const [y, n] of [
    [y1, 1],
    [y0, -1],
  ] as const)
    b.qd(
      P(x0! + nx, y, z0! + nz),
      P(x1! + nx, y, z1! + nz),
      P(x1! - nx, y, z1! - nz),
      P(x0! - nx, y, z0! - nz),
      [0, n, 0],
      c,
    );
  for (const s of [1, -1])
    b.qd(
      P(x0! + s * nx, y0, z0! + s * nz),
      P(x1! + s * nx, y0, z1! + s * nz),
      P(x1! + s * nx, y1, z1! + s * nz),
      P(x0! + s * nx, y1, z0! + s * nz),
      [(s * nx) / e, 0, (s * nz) / e],
      c,
    );
}
/** Disco com dentes, de frente. */
function engrenagem(b: Pincel, x: number, z: number, r: number, y0: number, y1: number, n: number, c: string): void {
  const p = (a: number, q: number, y: number): [number, number, number] => [
    x + q * Math.cos(a),
    y,
    z + q * Math.sin(a),
  ];
  const passo = (2 * Math.PI) / n;
  for (let k = 0; k < n; k++)
    for (const [a, e, q] of [
      [k * passo, (k + 0.5) * passo, r],
      [(k + 0.5) * passo, (k + 1) * passo, r * 0.84],
    ] as const) {
      const m = (a + e) / 2;
      b.qd(p(a, r * 0.45, y1), p(a, q, y1), p(e, q, y1), p(e, r * 0.45, y1), [0, 1, 0], c);
      b.qd(p(a, q, y0), p(a, q, y1), p(e, q, y1), p(e, q, y0), [Math.cos(m), 0, Math.sin(m)], c, 0.85);
    }
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5;
    barra(b, [x, z], [x + r * 0.5 * Math.cos(a), z + r * 0.5 * Math.sin(a)], y0, y1 - 0.2, r * 0.07, c);
  }
}
/** Três pernas abertas, do centro até o raio r. */
const tripe = (b: Pincel, z: number, r: number, c: string) => {
  for (const a of [90, 210, 330]) {
    const t = (a * Math.PI) / 180;
    const [x, y] = [Math.cos(t), Math.sin(t)];
    const [u, v] = [-y * 1.6, x * 1.6];
    b.qd([u, v, z], [-u, -v, z], [x * r - u, y * r - v, 0], [x * r + u, y * r + v, 0], [x * 0.6, y * 0.6, 0.5], c);
    b.qd([u, v, z - 3], [-u, -v, z - 3], [x * r - u, y * r - v, 0], [x * r + u, y * r + v, 0], [-x, -y, 0], c, 0.7);
  }
};
const shape = (b: Pincel, x: number, w: number, y0: number, y1: number, h: number, c: string, faixa: string) => {
  // prancha de skate em pé, com as pontas arredondadas
  b.cx(x - w, x + w, y0, y1, h * 0.12, h * 0.88, c);
  b.cx(x - w * 0.8, x + w * 0.8, y0, y1, h * 0.04, h * 0.96, c);
  b.cx(x - w * 0.5, x + w * 0.5, y0, y1, 0, h, c);
  b.cx(x - w, x + w, y1, y1 + 0.3, h * 0.4, h * 0.5, faixa);
  b.cx(x - w, x + w, y1, y1 + 0.3, h * 0.54, h * 0.58, faixa);
  for (const z of [0.2, 0.76]) b.cx(x - w * 0.5, x + w * 0.5, y1, y1 + 1.4, h * z, h * (z + 0.05), INOX);
};
/** Boneco de herói, desenho próprio. */
const heroi = (b: Pincel, x: number, h: number, roupa: string, capa: string, pose: number) => {
  const u = h / 30;
  for (const s of [-1, 1]) {
    b.cx(x + s * 2.1 * u - 1.4 * u, x + s * 2.1 * u + 1.4 * u, -1.4 * u, 1.4 * u, 2, 11 * u, roupa);
    b.cx(x + s * 2.1 * u - 1.6 * u, x + s * 2.1 * u + 1.6 * u, -1.6 * u, 2.4 * u, 1.4, 5 * u, capa);
  }
  b.cx(x - 3.8 * u, x + 3.8 * u, -1.8 * u, 1.8 * u, 11 * u, 21 * u, roupa);
  b.cx(x - 3.9 * u, x + 3.9 * u, -1.9 * u, 1.9 * u, 11 * u, 12.6 * u, '#ffcf3a');
  b.cx(x - 1.4 * u, x + 1.4 * u, 1.8 * u, 2.1 * u, 15 * u, 18.4 * u, '#ffcf3a');
  b.cx(x - 4.6 * u, x + 4.6 * u, -3 * u, -2 * u, 5 * u, 21 * u, capa);
  bola(b, x, 0, 24.4 * u, 3 * u, '#d9a27a', 6);
  b.ci(x, 0, 24.4 * u, 27.6 * u, 3.15 * u, 1.4 * u, capa);
  // um braço para o alto, ou os dois na cintura
  b.cx(x + 3.8 * u, x + 6 * u, -1.1 * u, 1.1 * u, pose ? 19 * u : 13 * u, pose ? 29 * u : 21 * u, roupa);
  b.cx(x - 6 * u, x - 3.8 * u, -1.1 * u, 1.1 * u, 12 * u, 21 * u, roupa);
  b.cx(x + 3.7 * u, x + 6.1 * u, -1.2 * u, 1.2 * u, pose ? 27.4 * u : 12 * u, pose ? 30 * u : 14 * u, capa);
};

export const colecoes: Record<string, Modelo> = {
  // ---- espaço e União Soviética
  satl: (b, w, d, h) => {
    const r = Math.min(w, d) * 0.5;
    b.ci(0, 0, 0, 3, r, r * 0.9, MOGNO);
    b.ci(0, 0, 3, h * 0.55, 1, 1, LATAO);
    bola(b, 0, 0, h * 0.55 + r, r, '#cfd4dd', 10);
    b.ci(0, 0, h * 0.55 + r - 0.8, h * 0.55 + r + 0.8, r * 1.05, r * 1.05, INOX, 0, 1, 24);
    // quatro antenas para trás
    for (const s of [-1, 1]) {
      barra(b, [s * r * 0.6, h * 0.55 + r * 1.6], [s * w * 0.95, h], -0.5, 0.5, 0.5, INOX);
      barra(b, [s * r * 0.8, h * 0.55 + r * 0.7], [s * w * 0.98, h * 0.42], -0.5, 0.5, 0.5, INOX);
    }
  },
  samo: (b, w, d, h, c) => {
    const r = Math.min(w, d);
    b.ci(0, 0, 0, h * 0.08, r * 0.62, r * 0.62, c);
    b.ci(0, 0, h * 0.08, h * 0.2, r * 0.3, r * 0.42, c);
    b.ci(0, 0, h * 0.2, h * 0.36, r * 0.42, r * 0.74, c);
    b.ci(0, 0, h * 0.36, h * 0.6, r * 0.74, r * 0.78, c);
    b.ci(0, 0, h * 0.6, h * 0.68, r * 0.84, r * 0.5, c);
    b.ci(0, 0, h * 0.68, h * 0.76, r * 0.3, r * 0.34, c);
    b.ci(0, 0, h * 0.76, h * 0.92, r * 0.36, r * 0.24, '#b3261e');
    b.ci(0, 0, h * 0.92, h, r * 0.08, r * 0.08, c);
    for (const s of [-1, 1]) {
      b.cx(s * r * 0.86 - 1.4, s * r * 0.86 + 1.4, -1.2, 1.2, h * 0.44, h * 0.6, K);
      b.cx(Math.min(s * r * 0.7, s * r * 0.9), Math.max(s * r * 0.7, s * r * 0.9), -0.8, 0.8, h * 0.58, h * 0.6, c);
    }
    b.cx(-0.9, 0.9, r * 0.7, r * 0.98, h * 0.27, h * 0.31, c);
    b.cx(-2.4, 2.4, r * 0.86, r * 0.92, h * 0.31, h * 0.34, K);
  },
  matr: (b, w, d, h) => {
    const L = [1, 0.8, 0.62, 0.46];
    let x = -w;
    for (const [k, e] of L.entries()) {
      const r = (w / 2.88) * e;
      const a = h * e;
      const veu = ['#b3261e', '#24476b', '#3e7a4c', '#c89a3c'][k]!;
      x += r;
      b.ci(x, 0, 0, a * 0.3, r * 0.72, r, veu);
      b.ci(x, 0, a * 0.3, a * 0.55, r, r * 0.66, veu);
      b.ci(x, 0, a * 0.55, a * 0.85, r * 0.66, r * 0.6, veu);
      b.ci(x, 0, a * 0.85, a, r * 0.6, r * 0.16, veu);
      // rosto e avental, na frente
      b.ci(x, r * 0.3, a * 0.6, a * 0.86, r * 0.44, r * 0.4, '#f0cfae');
      b.ci(x, r * 0.24, a * 0.08, a * 0.46, r * 0.62, r * 0.66, '#f2e6c8');
      x += r;
    }
  },
  radi: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 1, h - 3, c);
    b.cx(-w + 3, w - 3, -d, d - 1, h - 3, h, c);
    b.cx(-w + 2.5, w - 2.5, d - 1, d - 0.4, h * 0.34, h - 4, '#cdb58a');
    for (let k = 0; k < 9; k++) {
      const x = -w + 4 + ((2 * w - 8) * k) / 8;
      b.cx(x - 0.4, x + 0.4, d - 0.4, d - 0.1, h * 0.34, h - 4, '#a88c5e');
    }
    b.cx(-w + 9, w - 9, d - 1, d - 0.5, h * 0.12, h * 0.28, '#ffdf9a', 4);
    for (const s of [-1, 1]) {
      b.cx(s * (w - 5) - 2, s * (w - 5) + 2, d - 1, d + 0.8, h * 0.12, h * 0.28, '#efe2c6');
    }
  },
  estre: (b, w, d, h, c) => {
    // cinco pontas, em faixas finas
    const r = Math.min(w, h * 0.526);
    const n = 30;
    const L = Array.from({ length: 10 }, (_, k) => {
      const [a, q] = [(k * Math.PI) / 5, k % 2 ? r * 0.42 : r];
      return [q * Math.sin(a), h - r + q * Math.cos(a)] as const;
    });
    for (let k = 0; k < n; k++) {
      const z = (h * (k + 0.5)) / n;
      const x: number[] = [];
      L.forEach(([x0, z0], q) => {
        const [x1, z1] = L[(q + 1) % 10]!;
        if (z0 > z !== z1 > z) x.push(x0 + ((x1 - x0) * (z - z0)) / (z1 - z0));
      });
      x.sort((p, q) => p - q);
      for (let q = 0; q + 1 < x.length; q += 2) b.cx(x[q]!, x[q + 1]!, -d + 1, d, (h * k) / n, (h * (k + 1)) / n, c, 4);
    }
  },
  // ---- engenharia
  pran: (b, w, d, h, c) => {
    // tampo inclinado sobre dois cavaletes, com régua paralela e folha
    const [z0, z1] = [h * 0.66, h];
    const [y0, y1] = [d - 4, -d + 6];
    const n: [number, number, number] = [0, z1 - z0, y0 - y1].map((v) => v / Math.hypot(z1 - z0, y0 - y1)) as never;
    const plano = (x0: number, x1: number, t0: number, t1: number, e: number, cor: string) => {
      const P = (x: number, t: number, q: number): [number, number, number] => [
        x,
        y0 + (y1 - y0) * t + n[1] * q,
        z0 + (z1 - z0) * t + n[2] * q,
      ];
      b.qd(P(x0, t0, e), P(x1, t0, e), P(x1, t1, e), P(x0, t1, e), n, cor);
      b.qd(P(x0, t0, e - 2), P(x1, t0, e - 2), P(x1, t0, e), P(x0, t0, e), [0, 1, 0], cor, 0.85);
      for (const x of [x0, x1])
        b.qd(P(x, t0, e - 2), P(x, t1, e - 2), P(x, t1, e), P(x, t0, e), [x < 0 ? -1 : 1, 0, 0], cor, 0.9);
      b.qd(P(x0, t0, e - 2), P(x1, t0, e - 2), P(x1, t1, e - 2), P(x0, t1, e - 2), [0, -n[1], -n[2]], cor, 0.7);
    };
    plano(-w, w, 0, 1, 0, c);
    plano(-w * 0.72, w * 0.72, 0.14, 0.86, 0.4, '#1d4e89');
    plano(-w * 0.5, -w * 0.06, 0.28, 0.32, 0.6, '#dbe8f5');
    plano(-w * 0.5, -w * 0.46, 0.28, 0.66, 0.6, '#dbe8f5');
    plano(-w * 0.1, -w * 0.06, 0.28, 0.66, 0.6, '#dbe8f5');
    plano(-w * 0.5, -w * 0.06, 0.62, 0.66, 0.6, '#dbe8f5');
    plano(w * 0.16, w * 0.58, 0.2, 0.3, 0.6, '#dbe8f5');
    plano(-w * 0.96, w * 0.96, 0.48, 0.54, 1.6, INOX);
    for (const s of [-1, 1]) {
      const x = s * (w - 10);
      b.cx(x - 2, x + 2, d - 12, d - 8, 0, z0 + 1, K);
      b.cx(x - 2, x + 2, -d + 8, -d + 12, 0, z1 - 5, K);
      b.cx(x - 2, x + 2, -d + 4, d - 4, 0, 3, K);
    }
    b.cx(-w + 10, w - 10, -d + 9, -d + 11, 20, 24, K);
  },
  capa: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h * 0.12, w, w, c, 0, d / w, 24);
    b.ci(0, -d * 0.06, h * 0.12, h * 0.5, w * 0.86, w * 0.8, c, 0, d / w, 24);
    b.ci(0, -d * 0.06, h * 0.5, h * 0.82, w * 0.8, w * 0.52, c, 0, d / w, 24);
    b.ci(0, -d * 0.06, h * 0.82, h * 0.94, w * 0.52, w * 0.12, c, 0, d / w, 24);
    b.cx(-w * 0.12, w * 0.12, -d * 0.66, d * 0.56, h * 0.6, h, c);
  },
  pont: (b, w, d, h, c) => {
    // treliça sobre dois apoios, em uma base de madeira
    b.cx(-w, w, -d, d, 0, 2, MOGNO);
    for (const s of [-1, 1]) b.cx(s * (w - 6) - 3, s * (w - 6) + 3, -d + 2, d - 2, 2, h * 0.36, '#b9b3a6');
    b.cx(-w + 3, w - 3, -d + 3, d - 3, h * 0.36, h * 0.42, '#5a5d66');
    const n = 6;
    const L = 2 * w - 8;
    for (const y of [-d + 2, d - 3.2]) {
      const P = (k: number) => -w + 4 + (L * k) / n;
      barra(b, [P(1), h - 1], [P(n - 1), h - 1], y, y + 1.2, 0.9, c);
      barra(b, [P(0), h * 0.42], [P(n), h * 0.42], y, y + 1.2, 0.9, c);
      for (let k = 0; k < n; k++)
        barra(b, [P(k), k % 2 ? h - 1 : h * 0.42], [P(k + 1), k % 2 ? h * 0.42 : h - 1], y, y + 1.2, 0.7, c);
      for (let k = 1; k < n; k++) barra(b, [P(k), h * 0.42], [P(k), h - 1], y, y + 1.2, 0.5, c);
    }
  },
  engr: (b, w, d, h, c) => {
    const r = Math.min(w, h / 2);
    engrenagem(b, -w + r * 0.68, h - r * 0.68, r * 0.68, -d, d * 0.2, 16, c);
    engrenagem(b, w - r * 0.46, r * 0.62, r * 0.46, -d, 0, 11, LATAO);
    engrenagem(b, -w + r * 0.42, r * 0.36, r * 0.34, -d, -d * 0.2, 9, '#a4602f');
    const [x, z] = [-w + r * 0.68, h - r * 0.68];
    barra(b, [x, z], [x + r * 0.26, z + r * 0.3], d * 0.3, d * 0.7, 0.9, '#f2f3f7');
    barra(b, [x, z], [x - r * 0.12, z + r * 0.54], d * 0.3, d * 0.7, 0.7, '#f2f3f7');
  },
  // ---- mapas
  glob: (b, w, d, h, c) => {
    const r = Math.min(w, d) * 0.86;
    const z = h - r - 2;
    for (const x of [-1, 1]) for (const y of [-1, 1]) b.ci(x * r * 0.72, y * r * 0.72, 0, z - 2, 1.5, 2.4, c);
    b.ci(0, 0, h * 0.22, h * 0.22 + 2, r * 0.6, r * 0.6, c);
    planeta(b, z, r * 0.88);
    b.ci(0, 0, z - 2, z + 1, Math.min(w, d), Math.min(w, d), c, 0, 1, 28);
  },
  globm: (b, w, d, h, c) => {
    const r = Math.min(w, d) * 0.84;
    const z = h - r - 1.5;
    b.ci(0, 0, 0, 2, r * 0.7, r * 0.64, c);
    b.ci(0, 0, 2, z - r + 1, 1.4, 1.2, LATAO);
    planeta(b, z, r);
    b.ci(0, 0, z + r * 0.98, h, 0.8, 0.8, LATAO);
    b.ci(0, 0, z - 0.4, z + 0.4, r * 1.06, r * 1.06, LATAO, 0, 1, 24);
  },
  tubo: (b, w, d, h, c) => {
    const r = Math.min(w, d);
    b.ci(0, 0, 0, h * 0.5, r * 0.8, r, c);
    for (const [k, [x, y, a]] of (
      [
        [-0.4, -0.3, 1],
        [0.35, -0.42, 0.9],
        [0, 0.36, 0.84],
        [0.5, 0.2, 0.76],
        [-0.5, 0.3, 0.72],
      ] as const
    ).entries()) {
      b.ci(x * r, y * r, h * 0.3, h * a, r * 0.17, r * 0.17, k % 2 ? '#e2d3a9' : '#efe6cd');
      b.ci(x * r, y * r, h * a, h * a + 0.3, r * 0.1, r * 0.1, '#8a6b45');
    }
  },
  lune: (b, w, d, h, c) => {
    tripe(b, h * 0.76, Math.min(w, d) * 0.92, MOGNO);
    b.ci(0, 0, h * 0.72, h * 0.84, 3, 2.4, LATAO);
    // tubo de latão em três partes, apontado para a frente e para cima
    const P = (t: number) => [(-d + 2 * d * t) * 0.98, h * 0.8 + h * 0.18 * t] as const;
    for (const [a, e, r, cor] of [
      [0, 0.3, 2.4, LATAO],
      [0.28, 0.66, 3.4, c],
      [0.64, 1, 4.4, LATAO],
    ] as const) {
      const [y0, z0] = P(a);
      const [y1, z1] = P(e);
      for (let k = 0; k < 8; k++) {
        const [f, g] = [(k * Math.PI) / 4, ((k + 1) * Math.PI) / 4];
        const m = (f + g) / 2;
        b.qd(
          [r * Math.cos(f), y0, z0 + r * Math.sin(f)],
          [r * Math.cos(f), y1, z1 + r * Math.sin(f)],
          [r * Math.cos(g), y1, z1 + r * Math.sin(g)],
          [r * Math.cos(g), y0, z0 + r * Math.sin(g)],
          [Math.cos(m), 0, Math.sin(m)],
          cor,
        );
      }
      b.cx(-r * 0.7, r * 0.7, y1 - 0.4, y1, z1 - r * 0.7, z1 + r * 0.7, '#22303c');
    }
  },
  mapot: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 6, h, c);
    b.cx(-w + 3, w - 3, -d + 3, d - 4, 0, 6, K);
    const n = Math.max(3, Math.round((h - 8) / 10));
    for (let k = 0; k < n; k++) {
      const z = 7 + ((h - 9) * k) / n;
      const e = (h - 9) / n;
      b.cx(-w + 2, w - 2, d, d + 0.6, z, z + 0.7, K);
      for (const s of [-1, 1]) {
        b.cx(s * w * 0.5 - 5, s * w * 0.5 + 5, d, d + 0.8, z + e * 0.4, z + e * 0.8, '#efe6cd');
        b.cx(s * w * 0.5 - 4, s * w * 0.5 + 4, d, d + 1.8, z + e * 0.22, z + e * 0.36, LATAO);
      }
    }
  },
  // ---- gentleman
  chest: (b, w, d, h, c) => {
    // braços e encosto da mesma altura, em rolo, com botões
    const a = Math.min(17, w * 0.34);
    for (const x of [-1, 1]) for (const y of [-1, 1]) b.ci(x * (w - 6), y * (d - 6), 0, 8, 2, 3, MOGNO);
    b.cx(-w + 2, w - 2, -d + 2, d - 2, 8, 30, c);
    b.cx(-w + 2, w - 2, -d + 2, -d + 20, 30, h - 8, c);
    b.cx(-w, w, -d, -d + 22, h - 10, h - 2, c);
    b.cx(-w + 1.5, w - 1.5, -d + 2, -d + 20, h - 2, h, c);
    for (const s of [-1, 1]) {
      const [x0, x1] = s < 0 ? [-w, -w + a] : [w - a, w];
      b.cx(x0 + 2, x1 - 2, -d + 6, d - 2, 30, h - 8, c);
      b.cx(x0, x1, -d + 6, d, h - 10, h - 2, c);
      b.cx(x0 + 2, x1 - 2, -d + 6, d - 1, h - 2, h, c);
      b.cx((x0 + x1) / 2 - 1, (x0 + x1) / 2 + 1, d, d + 0.6, h - 7, h - 5, LATAO);
    }
    const n = Math.max(1, Math.round((2 * w - 2 * a) / 62));
    const g = (2 * w - 2 * a) / n;
    for (let k = 0; k < n; k++) b.cx(-w + a + k * g + 0.6, -w + a + (k + 1) * g - 0.6, -d + 20, d + 0.6, 30, 43, c);
    const m = Math.round((2 * w - 2 * a) / 14);
    for (let l = 0; l < 2; l++)
      for (let k = 0; k < m - l; k++) {
        const x = -w + a + ((2 * w - 2 * a) * (k + 0.5 + l / 2)) / m;
        b.cx(x - 0.9, x + 0.9, -d + 20, -d + 20.8, h - 24 + l * 8, h - 22.2 + l * 8, '#1f1511');
      }
  },
  cabi: (b, w, d, h, c) => {
    const r = Math.min(w, d);
    b.ci(0, 0, 0, 3, r * 0.75, r * 0.68, c);
    b.ci(0, 0, 3, h - 4, 1.8, 1.5, c);
    bola(b, 0, 0, h - 3, 3, c, 6);
    for (const s of [-1, 1]) {
      barra(b, [0, h - 24], [s * r * 0.8, h - 10], -0.9, 0.9, 0.9, c);
      b.cx(-0.9, 0.9, Math.min(0, s * r * 0.6), Math.max(0, s * r * 0.6), h - 20, h - 18, c);
    }
    // chapéu, casaco e guarda-chuva
    b.ci(r * 0.62, 0, h - 11, h - 10, r * 0.42, r * 0.42, '#25262b', 0, 1, 20);
    b.ci(r * 0.62, 0, h - 10, h, r * 0.25, r * 0.22, '#25262b', 0, 1, 20);
    b.ci(r * 0.62, 0, h - 10, h - 8, r * 0.26, r * 0.26, '#7a2130', 0, 1, 20);
    b.cx(-r * 0.92, -r * 0.34, -r * 0.3, r * 0.3, h * 0.42, h - 16, '#4a4f5c');
    b.cx(-r * 0.86, -r * 0.4, r * 0.3, r * 0.34, h * 0.42, h - 16, '#3b404c');
    b.ci(r * 0.3, r * 0.44, 3, h * 0.42, 0.6, 3, '#7a2130');
    b.ci(r * 0.3, r * 0.44, h * 0.42, h * 0.52, 0.9, 0.9, MOGNO);
  },
  garr: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 1.4, c);
    b.ci(-w * 0.4, 0, 1.4, h * 0.42, d * 0.56, d * 0.56, '#c98b3c');
    b.ci(-w * 0.4, 0, h * 0.42, h * 0.6, d * 0.56, d * 0.18, '#dfe7ea');
    b.ci(-w * 0.4, 0, h * 0.6, h * 0.8, d * 0.18, d * 0.2, '#dfe7ea');
    b.ci(-w * 0.4, 0, h * 0.8, h, d * 0.26, d * 0.2, '#dfe7ea');
    for (const [x, y] of [
      [0.22, -0.3],
      [0.66, 0.24],
    ] as const) {
      b.ci(x * w, y * d, 1.4, 3.6, d * 0.32, d * 0.32, '#c98b3c');
      b.ci(x * w, y * d, 3.6, h * 0.34, d * 0.32, d * 0.36, '#dfe7ea');
    }
  },
  // ---- skate
  skat: (b, w, d, h, c) => {
    for (const x of [-w * 0.58, w * 0.58]) {
      b.cx(x - 1.4, x + 1.4, -d * 0.7, d * 0.7, h * 0.24, h * 0.62, INOX);
      for (const s of [-1, 1]) b.cx(x - 2.8, x + 2.8, s * d * 0.78 - 1.8, s * d * 0.78 + 1.8, 0, h * 0.5, '#f7f2e4');
    }
    b.cx(-w * 0.74, w * 0.74, -d, d, h * 0.62, h * 0.72, c);
    b.cx(-w * 0.74, w * 0.74, -d, d, h * 0.72, h * 0.76, '#1b1c21');
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): [number, number, number] => [s * x, y, z];
      const [a, e] = [w * 0.74, w];
      b.qd(P(a, -d, h * 0.76), P(a, d, h * 0.76), P(e, d * 0.55, h), P(e, -d * 0.55, h), [-s * 0.4, 0, 0.9], '#1b1c21');
      b.qd(P(a, -d, h * 0.62), P(a, d, h * 0.62), P(e, d * 0.55, h - 1), P(e, -d * 0.55, h - 1), [s * 0.4, 0, -0.9], c);
      b.qd(P(a, d, h * 0.62), P(e, d * 0.55, h - 1), P(e, d * 0.55, h), P(a, d, h * 0.76), [0, 1, 0], c);
    }
  },
  skap: (b, w, d, h, c) => {
    const n = Math.max(1, Math.round((2 * w) / 24));
    const L = [
      [c, '#ffd24a'],
      ['#24476b', '#f2f3f7'],
      ['#e9dcc6', '#1d1f26'],
      ['#3e7a4c', '#ffd24a'],
    ];
    for (let k = 0; k < n; k++) {
      const x = -w + (2 * w * (k + 0.5)) / n;
      b.cx(x - 3, x + 3, -d, -d * 0.2, h * 0.45, h * 0.5, K);
      shape(b, x, Math.min(10, w / n - 1), -d * 0.2, d * 0.3, h, L[k % 4]![0]!, L[k % 4]![1]!);
    }
  },
  ramp: (b, w, d, h, c) => {
    // quarto de cano, com a curva virada para a frente
    const n = 9;
    const P = (k: number): [number, number] => {
      const t = ((k / n) * Math.PI) / 2.35;
      return [
        -d * 0.5 + 1.5 * d * (1 - Math.sin(t) / Math.sin(Math.PI / 2.35)),
        (h * (1 - Math.cos(t))) / (1 - Math.cos(Math.PI / 2.35)),
      ];
    };
    b.cx(-w, w, -d, -d * 0.5, 0, h, c);
    b.cx(-w, w, -d * 0.52, -d * 0.46, h - 2, h + 1, INOX);
    for (let k = 0; k < n; k++) {
      const [y0, z0] = P(k);
      const [y1, z1] = P(k + 1);
      const l = Math.hypot(y0 - y1, z1 - z0);
      b.qd([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1], [0, (z1 - z0) / l, (y0 - y1) / l], '#c9a677');
      for (const s of [-1, 1]) b.qd([s * w, y0, 0], [s * w, y1, 0], [s * w, y1, z1], [s * w, y0, z0], [s, 0, 0], c);
    }
  },
  boom: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 0, h * 0.78, c);
    for (const s of [-1, 1]) {
      b.cx(s * w * 0.66 - 1, s * w * 0.66 + 1, -1, 1, h * 0.78, h, INOX);
      const r = Math.min(w * 0.27, h * 0.3);
      for (const [q, cor, e] of [
        [r, INOX, 0.2],
        [r * 0.86, '#17181d', 0.5],
        [r * 0.34, '#4a4d57', 0.9],
      ] as const)
        for (let k = 0; k < 10; k++) {
          const [f, g] = [(k * Math.PI) / 5, ((k + 1) * Math.PI) / 5];
          const [x, z, y] = [s * w * 0.66, h * 0.38, d - 1 + e];
          const m: [number, number, number] = [x, y, z];
          const A: [number, number, number] = [x + q * Math.cos(f), y, z + q * Math.sin(f)];
          const B: [number, number, number] = [x + q * Math.cos(g), y, z + q * Math.sin(g)];
          b.qd(m, A, B, m, [0, 1, 0], cor);
        }
    }
    b.cx(-w * 0.68, w * 0.68, -1, 1, h - 2, h, INOX);
    b.cx(-w * 0.26, w * 0.26, d - 1, d - 0.4, h * 0.14, h * 0.46, '#2b2d35');
    b.cx(-w * 0.2, w * 0.2, d - 0.4, d - 0.2, h * 0.22, h * 0.38, '#efe2c6');
    b.cx(-w * 0.26, w * 0.26, d - 1, d - 0.4, h * 0.56, h * 0.68, '#ffc777', 4);
  },
  // ---- livros e ideias
  pilh: (b, w, d, h) => {
    const n = Math.max(3, Math.round(h / 4.4));
    for (let k = 0; k < n; k++) {
      const [z0, z1] = [(h * k) / n, (h * (k + 1)) / n];
      const [u, v] = [w * (0.82 + ((k * 3) % 4) * 0.06), d * (0.8 + ((k * 5) % 4) * 0.066)];
      const x = (w - u) * (k % 2 ? 1 : -1);
      b.cx(x - u, x + u, -v, v, z0, z0 + 0.6, LIVROS[(k * 5) % 6]!);
      b.cx(x - u + 1, x + u - 1, -v + 1, v - 0.8, z0 + 0.6, z1 - 0.6, '#f0e8d4');
      b.cx(x - u, x - u + 0.8, -v, v, z0, z1, LIVROS[(k * 5) % 6]!);
      b.cx(x - u, x + u, v - 0.8, v, z0, z1, LIVROS[(k * 5) % 6]!);
      b.cx(x - u, x + u, -v, v, z1 - 0.6, z1, LIVROS[(k * 5) % 6]!);
    }
  },
  bibl: (b, w, d, h, c) => {
    b.cx(-w, w, -d, -d + 1.5, 0, h, c);
    b.cx(-w, w, -d, d, h - 3, h, c);
    b.cx(-w, w, -d, d - 1, 0, 7, c);
    const m = Math.max(1, Math.round((2 * w) / 60)); // vãos na largura
    const n = Math.max(2, Math.round((h - 10) / 34));
    const L = (2 * w - 2.4) / m;
    for (let k = 0; k <= m; k++) b.cx(-w + k * L, -w + k * L + 2.4, -d, d, 0, h, c);
    for (let l = 0; l < n; l++) {
      const [z, e] = [7 + ((h - 10) * l) / n, (h - 10) / n];
      if (l) b.cx(-w, w, -d, d, z - 2, z, c);
      for (let k = 0; k < m; k++) {
        let x = -w + k * L + 3;
        // alguns vãos têm folga e uma pilha deitada
        const cheio = (l * 3 + k * 5) % 4 !== 1;
        const fim = -w + (k + 1) * L - (cheio ? 1 : L * 0.42);
        for (let q = l * 7 + k * 3; x < fim - 3; q++) {
          const g = 2.4 + ((q * 7) % 5) * 0.6;
          b.cx(
            x,
            x + g,
            -d + 3,
            d - 2 - ((q * 3) % 4),
            z,
            z + e * (0.62 + ((q * 5) % 7) * 0.035),
            LIVROS[(q * 5 + l) % 6]!,
          );
          x += g + 0.2;
        }
        if (!cheio)
          for (let q = 0; q < 3; q++)
            b.cx(fim + 1, fim + L * 0.38, -d + 4, d - 3, z + q * 3.4, z + q * 3.4 + 3, LIVROS[(q + l) % 6]!);
      }
    }
  },
  lous: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 0, h, c);
    b.cx(-w + 3, w - 3, d - 1, d - 0.7, 3, h - 3, '#24423a');
    b.cx(-w + 6, w - 6, d - 1, d + 4, 0, 1.6, c);
    b.cx(-w * 0.3, -w * 0.22, d + 1, d + 2, 1.6, 2.8, '#f7f7f2');
    b.cx(w * 0.4, w * 0.56, d, d + 3, 1.6, 4.4, '#7d5236');
    // um gráfico à esquerda e contas à direita, a giz
    const G = '#dfe8e0';
    const y = d - 0.6;
    barra(b, [-w * 0.86, h * 0.2], [-w * 0.2, h * 0.2], y, y + 0.1, 0.5, G);
    barra(b, [-w * 0.86, h * 0.2], [-w * 0.86, h * 0.86], y, y + 0.1, 0.5, G);
    const f = (t: number) => [-w * 0.86 + w * 0.62 * t, h * (0.22 + 0.58 * t * t)];
    for (let k = 0; k < 8; k++) barra(b, f(k / 8), f((k + 1) / 8), y, y + 0.1, 0.6, '#ffd98a');
    barra(b, f(0.35), [-w * 0.22, h * 0.6], y, y + 0.1, 0.4, '#f2a08c');
    for (let l = 0; l < 4; l++) {
      let x = -w * 0.06;
      for (let k = 0; k < 7 - ((l * 2) % 3); k++) {
        const g = w * (0.05 + ((k * 7 + l * 3) % 4) * 0.022);
        const z = h * (0.78 - l * 0.17);
        if (k % 3 === 2) {
          b.cx(x, x + g, y, y + 0.1, z + 1.4, z + 2.1, G);
          b.cx(x, x + g, y, y + 0.1, z + 3.6, z + 4.3, G);
        } else {
          barra(b, [x, z], [x + g, z + h * 0.08], y, y + 0.1, 0.4, G);
          barra(b, [x + g, z], [x, z + h * 0.08 * (k % 2)], y, y + 0.1, 0.4, G);
        }
        x += g + w * 0.03;
      }
    }
  },
  xadr: (b, w, d, h) => {
    b.cx(-w, w, -d, d, 0, 2, MOGNO);
    const [u, v] = [(w - 2) / 4, (d - 2) / 4];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        if ((i + j) % 2) b.cx((i - 4) * u, (i - 3) * u, (j - 4) * v, (j - 3) * v, 2, 2.3, '#ecd9b4');
    const r = Math.min(u, v) * 0.32;
    for (const [i, j, a, k] of [
      [0, 0, 0.8, 0],
      [4, 0, 1, 0],
      [3, 1, 0.9, 0],
      [7, 0, 0.6, 0],
      [1, 1, 0.45, 0],
      [5, 1, 0.45, 0],
      [4, 3, 0.45, 0],
      [2, 3, 0.7, 0],
      [0, 7, 0.6, 1],
      [4, 7, 1, 1],
      [5, 5, 0.7, 1],
      [3, 7, 0.9, 1],
      [1, 6, 0.45, 1],
      [3, 4, 0.45, 1],
      [6, 6, 0.45, 1],
      [7, 6, 0.45, 1],
    ] as const) {
      const [x, y, z, c] = [(i - 3.5) * u, (j - 3.5) * v, 2.3 + (h - 2.3) * a, k ? '#22201f' : '#f3ead6'];
      b.ci(x, y, 2.3, z - 1.6, r * 1.25, r * 0.5, c);
      b.ci(x, y, z - 1.8, z, r * 0.8, r * 0.5, c);
    }
  },
  maqu: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.24, c);
    b.cx(-w * 0.86, w * 0.86, -d, d * 0.1, h * 0.24, h * 0.62, c);
    b.cx(-w, w, -d * 0.62, -d * 0.24, h * 0.62, h * 0.78, K);
    for (const s of [-1, 1]) b.cx(s * w * 0.95 - 1, s * w * 0.95 + 1, -d * 0.6, -d * 0.26, h * 0.58, h * 0.84, INOX);
    b.cx(-w * 0.6, w * 0.6, -d * 0.4, -d * 0.36, h * 0.7, h, '#fbf7ea');
    b.cx(-w * 0.45, w * 0.3, -d * 0.36, -d * 0.34, h * 0.9, h * 0.92, '#5a5d66');
    for (let l = 0; l < 4; l++)
      for (let k = 0; k < 9; k++) {
        const [x, y] = [-w * 0.74 + (w * 1.48 * (k + 0.5)) / 9, d * (0.86 - l * 0.2)];
        b.ci(x, y, h * 0.24, h * (0.3 + l * 0.06), 0.9, 0.9, '#efe6cd', 0, 1, 8);
      }
  },
  bust: (b, w, d, h, c) => {
    b.cx(-w * 0.6, w * 0.6, -d * 0.6, d * 0.6, 0, h * 0.12, '#3a3733');
    b.ci(0, 0, h * 0.12, h * 0.2, w * 0.34, w * 0.3, c);
    b.ci(0, 0, h * 0.2, h * 0.38, w * 0.5, w * 0.96, c, 0, d / w);
    b.ci(0, 0, h * 0.38, h * 0.5, w * 0.96, w * 0.44, c, 0, d / w);
    b.ci(0, 0, h * 0.5, h * 0.6, w * 0.32, w * 0.3, c);
    bola(b, 0, 0, h * 0.77, h * 0.2, c, 9);
    // nariz, barba e cabelo
    b.cx(-0.9, 0.9, h * 0.17, h * 0.225, h * 0.73, h * 0.81, c);
    b.ci(0, h * 0.09, h * 0.54, h * 0.7, h * 0.07, h * 0.14, '#d5d1c8');
    b.ci(0, -h * 0.03, h * 0.82, h * 0.99, h * 0.21, h * 0.09, '#d5d1c8');
  },
  // ---- heróis
  bone: (b, w, d, h) => {
    b.cx(-w, w, -d, d, 0, 1.4, '#22242c');
    const n = Math.max(1, Math.round((2 * w) / 17));
    const L = [
      ['#1f3f8f', '#d62f2a'],
      ['#3e7a4c', '#7b3fa0'],
      ['#e08a2c', '#2b2d35'],
      ['#c43b6a', '#2a8f9c'],
    ];
    for (let k = 0; k < n; k++)
      heroi(b, -w + (2 * w * (k + 0.5)) / n, h * (k % 2 ? 0.86 : 1), L[k % 4]![0]!, L[k % 4]![1]!, (k + 1) % 2);
  },
  gibi: (b, w, d, h, c) => {
    const m = h * 0.62;
    b.cx(-w, w, -d, -d + 1, 0, m, c);
    b.cx(-w, w, d - 1, d, 0, m, c);
    b.cx(-w, -w + 1, -d, d, 0, m, c);
    b.cx(w - 1, w, -d, d, 0, m, c);
    b.cx(-w, w, -d, d, 0, 1, c);
    b.cx(-w * 0.4, w * 0.4, d, d + 0.3, m * 0.3, m * 0.7, '#ffcf3a');
    const L = ['#d62f2a', '#2f7fd1', '#ffcf3a', '#3e9a62', '#f2f3f7', '#7b3fa0'];
    const n = Math.round((2 * w - 4) / 1.7);
    for (let k = 0; k < n; k++) {
      const x = -w + 2 + ((2 * w - 4) * k) / n;
      b.cx(x, x + 1.3, -d + 2, d - 2, 1, h - ((k * 5) % 4), L[(k * 7) % 6]!);
    }
  },
  caph: (b, w, d, h, c) => {
    // capa e máscara penduradas em uma barra
    b.cx(-w * 0.9, w * 0.9, -d, -d + 3, h - 3, h - 1, K);
    const n = 8;
    for (let k = 0; k < n; k++) {
      const [t, e] = [k / n, (k + 1) / n];
      const X = (q: number, topo: boolean) => (topo ? w * 0.56 : w) * (2 * q - 1);
      const y = k % 2 ? d * 0.5 : d * 0.1;
      const y2 = k % 2 ? d * 0.1 : d * 0.5;
      const A: [number, number, number] = [X(t, true), -d * 0.2, h - 4];
      const B: [number, number, number] = [X(e, true), -d * 0.2, h - 4];
      b.qd(A, B, [X(e, false), y2, 2], [X(t, false), y, 2], [k % 2 ? -0.35 : 0.35, 0.93, 0], c, k % 2 ? 0.86 : 1);
    }
    b.cx(-w * 0.58, w * 0.58, -d * 0.3, d * 0.3, h - 8, h - 3, '#ffcf3a');
    b.cx(-9, 9, d * 0.5, d * 0.7, h * 0.62, h * 0.72, '#1f3f8f');
    for (const s of [-1, 1]) {
      b.cx(s * 4.4 - 2.4, s * 4.4 + 2.4, d * 0.7, d * 0.74, h * 0.65, h * 0.69, '#f7f7f2');
      b.cx(Math.min(s * 9, s * 12), Math.max(s * 9, s * 12), d * 0.5, d * 0.6, h * 0.66, h * 0.69, '#1f3f8f');
    }
  },
  // ---- simples e em conta
  cava: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, h - 3, h, c);
    for (const s of [-1, 1]) {
      const x = s * (w - 22);
      b.cx(x - 2, x + 2, -d + 4, d - 4, h - 8, h - 3, '#c9a677');
      for (const y of [-d + 7, d - 7])
        for (const q of [-1, 1]) barra(b, [x + q * 1.5, h - 6], [x + q * 15, 0], y - 1.6, y + 1.6, 1.8, '#c9a677');
      for (const y of [-d + 7, d - 7]) b.cx(x - 9, x + 9, y - 1, y + 1, h * 0.3, h * 0.3 + 3, '#c9a677');
    }
  },
  aco: (b, w, d, h, c) => {
    for (const x of [-w, w - 2.4]) for (const y of [-d, d - 2.4]) b.cx(x, x + 2.4, y, y + 2.4, 0, h, c);
    const n = Math.max(3, Math.round(h / 42));
    for (let k = 0; k <= n; k++) {
      const z = 6 + ((h - 9) * k) / n;
      b.cx(-w, w, -d, d, z, z + 2.6, c);
      if (k === n) break;
      if (k % 2) {
        // caixas de papelão
        b.cx(-w + 6, -w + 6 + w * 0.7, -d + 3, d - 3, z + 2.6, z + 24, '#c49a6c');
        b.cx(-w + 6 + w * 0.32, -w + 6 + w * 0.38, d - 3, d - 2.7, z + 2.6, z + 24, '#e2d3a9');
        b.cx(w * 0.1, w * 0.8, -d + 3, d - 4, z + 2.6, z + 18, '#b9b3a6');
      } else
        for (let q = 0; q < 9; q++)
          b.cx(-w + 7 + q * 4, -w + 10.6 + q * 4, -d + 5, d - 7, z + 2.6, z + 22 + ((q * 5) % 8), LIVROS[(q + k) % 6]!);
    }
  },
  palet: (b, w, d, h, c) => {
    estrado(b, w, d, 26);
    b.cx(-w + 2, w - 2, -d + 4, d - 2, 26, 44, '#f3f1ec');
    b.cx(-w + 1.5, w - 1.5, -d * 0.36, d - 1.5, 27, 46, c);
    b.cx(-w + 2, w - 2, -d, -d + 3, 26, h, '#c9a677');
    for (const s of [-1, 1]) b.cx(s * w * 0.48 - w * 0.4, s * w * 0.48 + w * 0.4, -d + 8, -d + 38, 44, 54, '#fbfaf7');
  },
  sofap: (b, w, d, h, c) => {
    estrado(b, w, d, 26);
    b.cx(-w + 2, w - 2, -d, -d + 3, 26, h - 6, '#c9a677');
    const n = Math.max(1, Math.round((2 * w) / 75));
    for (let k = 0; k < n; k++) {
      const [x0, x1] = [-w + 2 + ((2 * w - 4) * k) / n + 0.6, -w + 2 + ((2 * w - 4) * (k + 1)) / n - 0.6];
      b.cx(x0, x1, -d + 6, d - 1, 26, 40, c);
      b.cx(x0 + 1, x1 - 1, -d + 3, -d + 18, 40, h, c);
    }
  },
};
/** Paletes empilhados, com os vãos à vista. */
function estrado(b: Pincel, w: number, d: number, h: number): void {
  const M = '#c9a677';
  b.cx(-w + 3, w - 3, -d + 3, d - 3, 1, h - 3, '#4a3a2a');
  for (let k = 0; k < 2; k++) {
    const z = (h * k) / 2;
    b.cx(-w, w, -d, d, z + h / 2 - 2.4, z + h / 2, M);
    b.cx(-w, w, -d, d, z, z + 1.6, M);
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1])
        b.cx(x * (w - 6) - 6, x * (w - 6) + 6, y * (d - 5) - 5, y * (d - 5) + 5, z, z + h / 2 - 1, M);
  }
}
colecoes.chesp = colecoes.chest!;
