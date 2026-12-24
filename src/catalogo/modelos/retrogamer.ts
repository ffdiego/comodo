import { K } from './partes';
import type { Modelo, Pincel } from './pincel';

/** Desenho em blocos. Cada letra é uma cor de `cores`; ponto é vazio. */
function blocos(
  b: Pincel,
  linhas: string[],
  cores: Record<string, string>,
  [x, z]: [number, number],
  lado: number,
  [y0, y1]: [number, number],
  material = 4,
): void {
  linhas.forEach((l, i) =>
    [...l].forEach((q, j) => {
      const z1 = z + (linhas.length - i) * lado;
      if (cores[q]) b.cx(x + j * lado, x + (j + 1) * lado, y0, y1, z1 - lado, z1, cores[q], material);
    }),
  );
}
const NAVE = ['....a....', '...aaa...', '.b.aca.b.', '.baaaaab.', '.b.d.d.b.'];
const PEDRAS = ['e..f...e.', '...e..f..'];
const JOGO = { a: '#cfe8ff', b: '#ff7a59', c: '#3fb6d9', d: '#ffd24a', e: '#c86bd6', f: '#5fd08a' };
/** Joguinho na tela: uma nave genérica e pedras em blocos. */
const jogo = (b: Pincel, w: number, y: number, z0: number, z1: number) => {
  const u = Math.min((2 * w) / 12, (z1 - z0) / 10);
  b.cx(-w, w, y - 0.4, y, z0, z1, '#0d1430');
  blocos(b, NAVE, JOGO, [-4.5 * u, z0 + u * 0.8], u, [y, y + 0.3]);
  blocos(b, PEDRAS, JOGO, [-4.5 * u, z1 - 2.8 * u], u, [y, y + 0.3]);
};
const comandos = (b: Pincel, w: number, y: number, z: number) => {
  b.ci(-w * 0.5, y, z, z + 5, 0.7, 0.7, K);
  b.ci(-w * 0.5, y, z + 5, z + 8, 1.9, 1.5, '#e0523d');
  for (const [k, cor] of ['#ffd24a', '#3fb6d9', '#5fd08a'].entries())
    b.ci(w * (0.12 + k * 0.24), y + (k % 2 ? -1.5 : 1), z, z + 1, 1.7, 1.7, cor);
};

export const retrogamer: Record<string, Modelo> = {
  flip: (b, w, d, h, c) => {
    const painel = h * 0.56;
    b.cx(-w + 2, w - 2, -d + 2, d * 0.62, 0, 6, K);
    b.cx(-w + 2, w - 2, -d, d * 0.7, 6, painel - 6, c);
    b.cx(-w + 2, w - 2, -d, d, painel - 6, painel, K);
    b.cx(-w + 2, w - 2, -d, 0, painel, h, c);
    b.cx(-w + 2, w - 2, 0, d * 0.72, h - 22, h, c);
    // laterais recortadas, com uma faixa de cor
    for (const s of [-1, 1]) {
      const [a, e] = s < 0 ? [-w, -w + 2] : [w - 2, w];
      b.cx(a, e, -d, d * 0.74, 0, painel, c);
      b.cx(a, e, -d, d * 0.45, painel, h - 22, c);
      b.cx(a, e, -d, d * 0.76, h - 22, h, c);
      b.cx(a - (s < 0 ? 0.2 : 0), e + (s > 0 ? 0.2 : 0), -d + 4, d * 0.6, h * 0.3, h * 0.36, '#ff7a59');
      b.cx(a - (s < 0 ? 0.2 : 0), e + (s > 0 ? 0.2 : 0), -d + 4, d * 0.6, h * 0.38, h * 0.41, '#ffd24a');
    }
    jogo(b, w - 5, d * 0.1, painel + 6, h - 25);
    b.cx(-w + 4, w - 4, d * 0.72, d * 0.72 + 0.4, h - 19, h - 4, '#ffb45c', 4);
    comandos(b, w, d * 0.72, painel);
    // porta da ficha
    b.cx(-9, 9, d * 0.7, d * 0.7 + 0.6, h * 0.16, h * 0.34, K);
    for (const x of [-4, 4]) b.cx(x - 1, x + 1, d * 0.7 + 0.6, d * 0.7 + 0.9, h * 0.27, h * 0.3, '#ff5a3c', 4);
  },
  flipm: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h * 0.24, c);
    b.cx(-w, w, -d, -d * 0.1, h * 0.24, h, c);
    b.cx(-w, w, -d * 0.1, d * 0.3, h * 0.84, h, c);
    for (const s of [-1, 1]) b.cx(s < 0 ? -w : w - 1.6, s < 0 ? -w + 1.6 : w, -d * 0.1, d * 0.3, h * 0.24, h * 0.84, c);
    jogo(b, w - 3, 0, h * 0.3, h * 0.82);
    b.cx(-w + 2, w - 2, d * 0.3, d * 0.3 + 0.3, h * 0.87, h * 0.97, '#ffb45c', 4);
    comandos(b, w, d * 0.65, h * 0.24);
  },
  crt: (b, w, d, h, c) => {
    for (const x of [-0.7, 0.7]) b.cx(x * w - 2, x * w + 2, -d * 0.4, d * 0.7, 0, 1.5, K);
    b.cx(-w, w, d * 0.1, d - 1, 1.5, h, c);
    b.cx(-w * 0.8, w * 0.8, -d * 0.5, d * 0.1, 4, h - 4, c);
    b.cx(-w * 0.5, w * 0.5, -d, -d * 0.5, 8, h - 9, c);
    b.cx(-w + 2, w * 0.62, d - 1, d - 0.5, 5, h - 3, K);
    const u = -w * 0.19;
    b.cx(u - w * 0.72, u + w * 0.72, d - 0.5, d, 7, h - 5, '#0d1430');
    const l = Math.min((w * 1.44) / 12, (h - 12) / 9);
    blocos(b, NAVE, JOGO, [u - 4.5 * l, 8], l, [d, d + 0.3]);
    blocos(b, PEDRAS, JOGO, [u - 4.5 * l, h - 7 - 2 * l], l, [d, d + 0.3]);
    for (const z of [0.78, 0.6]) b.ci(w * 0.81, d - 0.5, h * z - 1.6, h * z + 1.6, 2, 2, '#8a93a8', 0, 0.6);
    for (let k = 0; k < 5; k++) b.cx(w * 0.7, w * 0.92, d - 1, d - 0.6, 6 + k * 2, 7 + k * 2, K);
  },
  vgame: (b, w, d, h, c) => {
    b.cx(-w, w * 0.45, -d, d * 0.5, 0, h * 0.75, c);
    b.cx(-w * 0.75, w * 0.2, -d * 0.7, -d * 0.1, h * 0.75, h * 0.8, K);
    b.cx(-w * 0.6, w * 0.05, -d * 0.55, -d * 0.3, h * 0.8, h * 1.0, '#6a6f7c');
    b.cx(-w * 0.85, -w * 0.7, d * 0.5, d * 0.5 + 0.3, h * 0.3, h * 0.42, '#ff5a3c', 4);
    // controle com direcional e dois botões
    b.cx(-w * 0.1, w, d * 0.6, d, 0, h * 0.28, '#d9d6cc');
    b.cx(w * 0.08, w * 0.28, d * 0.77, d * 0.84, h * 0.28, h * 0.36, K);
    b.cx(w * 0.16, w * 0.2, d * 0.66, d * 0.94, h * 0.28, h * 0.36, K);
    for (const x of [0.66, 0.84]) b.ci(x * w, d * 0.8, h * 0.28, h * 0.36, 1, 1, '#e0523d');
  },
  cart: (b, w, d, h) => {
    const cores = ['#e0523d', '#3f6fb5', '#ffd24a', '#3b3f52', '#5fa36a', '#c86b3a', '#7a5aa8'];
    const n = Math.max(3, Math.round(w / 1.6));
    const l = (2 * w) / n;
    for (let k = 0; k < n; k++) {
      const x = -w + k * l;
      const topo = h - ((k * 5) % 3) * 0.8;
      b.cx(x + 0.2, x + l - 0.2, -d, d, 0, topo, '#5b5f6b');
      b.cx(x + 0.5, x + l - 0.5, d, d + 0.2, h * 0.15, topo - 1.5, cores[k % cores.length]!);
    }
  },
};
export { blocos };
