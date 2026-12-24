import { K, folhas } from './partes';
import type { Modelo, Pincel } from './pincel';

/** Pés palito: mais finos embaixo e recuados. */
const palito = (b: Pincel, w: number, d: number, h: number, cor: string) => {
  for (const x of [-1, 1]) for (const y of [-1, 1]) b.ci(x * (w - 9), y * (d - 6), 0, h, 1, 2, cor, 0, 1, 10);
};

/** Móveis que dão o tom de cada estilo: pés palito, madeira baixa, palhinha e ripas. */
export const estilos: Record<string, Modelo> = {
  rackp: (b, w, d, h, c) => {
    palito(b, w, d, 18, c);
    b.cx(-w, w, -d, d, 18, h, c);
    const porta = w * 0.62;
    b.cx(-w + 2, -w + porta, d, d + 0.6, 20, h - 2, '#e8d9bd');
    b.cx(w - porta, w - 2, d, d + 0.6, 20, h - 2, '#e8d9bd');
    b.cx(-w + porta + 1, w - porta - 1, d - 0.4, d + 0.2, 20, h - 2, K);
    b.cx(-w + porta + 1, w - porta - 1, d - 0.4, d + 0.6, (18 + h) / 2, (18 + h) / 2 + 1.5, c);
    for (const s of [-1, 1]) b.ci(s * (w - porta + 5), d + 1, (18 + h) / 2 - 1.5, (18 + h) / 2 + 1.5, 1.4, 1.4, K);
  },
  armp: (b, w, d, h, c) => {
    const mad = '#8f5f38';
    for (const s of [-1, 1]) {
      const [a, e] = s < 0 ? [-w, -w + 4] : [w - 4, w];
      b.cx(a, e, d - 6, d - 2, 0, 54, mad);
      b.cx(a, e, -d + 6, -d + 10, 0, 54, mad);
      b.cx(a - 0.5, e + 0.5, -d + 2, d, 54, 57, mad);
    }
    b.cx(-w + 4, w - 4, -d + 6, d - 3, 26, 30, mad);
    b.cx(-w + 5, w - 5, -d + 12, d - 1, 30, 42, c);
    b.cx(-w + 5, w - 5, -d + 4, -d + 15, 42, h, c);
    b.cx(-w + 4, w - 4, -d + 1, -d + 4, 30, h - 6, mad);
  },
  puff: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h * 0.5, w * 0.88, w, c, 0, d / w, 24);
    b.ci(0, 0, h * 0.5, h, w, w * 0.86, c, 0, d / w, 24);
  },
  cbai: (b, w, d, h, c) => {
    // estrado largo e baixo, cabeceira ripada
    b.cx(-w + 6, w - 6, -d + 6, d - 8, 0, 12, K);
    b.cx(-w, w, -d + 4, d, 12, 22, c);
    b.cx(-w, w, -d, -d + 2, 0, h, c);
    const n = Math.max(6, Math.round((2 * w) / 9));
    for (let q = 0; q < n; q++) {
      const x = -w + (2 * w * q) / n;
      b.cx(x + 1, x + (2 * w) / n - 1, -d + 2, -d + 4, 22, h - 2, c);
    }
    b.cx(-w + 4, w - 4, -d + 5, d - 4, 22, 42, '#f5f1e8');
    b.cx(-w + 3, w - 3, -d + d * 0.8, d - 3, 24, 45, '#e4dbcb');
    b.cx(-w + 3, w - 3, d * 0.35, d - 2.5, 26, 47, '#a9a28f');
    for (const s of [-1, 1]) b.cx(s * w * 0.48 - w * 0.4, s * w * 0.48 + w * 0.4, -d + 7, -d + 38, 42, 52, '#fbf8f1');
  },
  rugr: (b, w, d, h, c) => {
    b.ci(0, 0, 0, 1.4, w, w, c, 0, d / w, 36);
    b.ci(0, 0, 1.4, 1.6, w * 0.8, w * 0.8, '#ede4d2', 0, d / w, 36);
    b.ci(0, 0, 1.6, 1.8, w * 0.72, w * 0.72, c, 0, d / w, 36);
  },
  ripa: (b, w, d, h, c) => {
    b.cx(-w, w, -d, -d + 1, 0, h, '#2a2320');
    const n = Math.max(2, Math.round((2 * w) / 5));
    const l = (2 * w) / n;
    for (let q = 0; q < n; q++) b.cx(-w + q * l + 0.9, -w + (q + 1) * l - 0.9, -d + 1, d, 0, h, c);
  },
  jibo: (b, w, d, h, c) => {
    // vaso pendurado no teto, com a folhagem caindo
    b.cx(-0.2, 0.2, -0.2, 0.2, h * 0.52, h, '#cdbb9b');
    b.ci(0, 0, h * 0.42, h * 0.54, w * 0.4, w * 0.62, '#b4634a');
    folhas(b, h * 0.5, h * 0.18, w * 0.95, c, 11);
    for (let q = 0; q < 9; q++) {
      const a = q * 2.4;
      const x = Math.cos(a) * w * 0.66;
      const y = Math.sin(a) * w * 0.66;
      const fim = h * (0.02 + (q % 4) * 0.09);
      b.cx(x - 0.3, x + 0.3, y - 0.3, y + 0.3, fim, h * 0.54, '#3f7f52');
      for (let z = fim; z < h * 0.5; z += 6) {
        const s = Math.round(z / 6) % 2 ? 1 : -1;
        b.qd(
          [x, y, z + 3],
          [x + s * 2, y + 2, z + 1],
          [x + s * 5, y, z - 2],
          [x + s * 2, y - 2, z + 1],
          [0.4, 0.4, 0.82],
          c,
        );
      }
    }
  },
  tampo: (b, w, d, h, c) => b.cx(-w, w, -d, d, 0, h, c),
};
