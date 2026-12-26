import { K, INOX, LOU, pes, cama, sofa, tv, mesa, armario, portas, estante, folhas, cooktop } from './partes';
import type { Modelo } from './pincel';

const clara = (h: string) => [1, 3, 5].reduce((s, k) => s + parseInt(h.slice(k, k + 2), 16), 0) > 200;

export const moveis: Record<string, Modelo> = {
  bed: cama(2),
  queen: cama(2),
  single: cama(1),
  sofa: sofa(2),
  sofa3: sofa(3),
  sofabed: sofa(2),
  arm: sofa(1),
  sofal: (b, w, d, h, c) => {
    const e = -d + 90;
    for (const [x, y] of [
      [-w + 4, -d + 4],
      [w - 8, -d + 4],
      [-w + 4, e - 8],
      [w - 8, d - 8],
      [w - 76, d - 8],
    ])
      b.cx(x, x + 4, y, y + 4, 0, 8, K);
    b.cx(-w, w, -d, e, 8, 30, c);
    b.cx(w - 78, w, e, d, 8, 30, c);
    b.cx(-w, w, -d, -d + 20, 30, h - 4, c);
    b.cx(-w, -w + 16, -d, e, 30, 56, c);
    b.cx(w - 14, w, -d, d - 50, 30, 60, c);
    b.cx(-w + 17, w - 79, -d + 20, e + 1, 30, 44, c);
    b.cx(w - 77, w - 15, -d + 20, d - 1, 30, 44, c);
    for (let q = 0; q < 3; q++)
      b.cx(-w + 18 + (q * (2 * w - 34)) / 3, -w + 14 + ((q + 1) * (2 * w - 34)) / 3, -d + 18, -d + 32, 44, h, c);
  },
  rack: (b, w, d, h, c) => {
    pes(b, w, d, 14);
    b.cx(-w, w, -d, d, 14, h, c);
    for (let q = 1; q < 3; q++) b.cx(-w + (2 * w * q) / 3 - 0.5, -w + (2 * w * q) / 3 + 0.5, d, d + 0.5, 16, h - 2, K);
    const v = Math.min(62, w * 0.9);
    b.cx(-14, 14, -d + 2, -d + 12, h, h + 1.5, K);
    b.cx(-3, 3, -d + 2, -d + 5, h, h + 8, K);
    tv(b, v, -d + 1, h + 7, v * 1.13);
  },
  tvp: (b, w, d, h) => {
    b.cx(-14, 14, -d, -d + 3, h * 0.3, h * 0.7, K);
    tv(b, w, d - 5.4, 0, h);
  },
  rackb: (b, w, d, h, c) => {
    pes(b, w, d, 14);
    b.cx(-w, w, -d, d, 14, h, c);
    for (let q = 1; q < 3; q++) b.cx(-w + (2 * w * q) / 3 - 0.5, -w + (2 * w * q) / 3 + 0.5, d, d + 0.5, 16, h - 2, K);
  },
  coffee: mesa(false),
  side: mesa(false),
  table: mesa(false),
  table4: mesa(false),
  desk: mesa(true),
  deskv: mesa(false),
  round: (b, w, d, h, c) => {
    b.ci(0, 0, 0, 3, w * 0.55, w * 0.55, K, 0, d / w);
    b.ci(0, 0, 3, h - 4, 3, 3, K);
    b.ci(0, 0, h - 4, h, w, w, c, 0, d / w, 28);
  },
  chair: (b, w, d, h, c) => {
    pes(b, w, d, 43);
    b.cx(-w, w, -d + 3, d, 43, 47, c);
    b.cx(-w + 2, -w + 5, -d + 1, -d + 4, 47, h - 2, K);
    b.cx(w - 5, w - 2, -d + 1, -d + 4, 47, h - 2, K);
    b.cx(-w, w, -d, -d + 4, h - 22, h, c);
  },
  stool: (b, w, d, h, c) => {
    pes(b, w, d, h - 4, 2.5);
    b.ci(0, 0, h - 4, h, w, w, c, 0, d / w);
    b.cx(-w + 3, w - 3, d - 5, d - 3, 20, 22, K);
  },
  office: (b, w, d, h, c) => {
    b.ci(0, 0, 2, 6, w * 0.85, w * 0.3, K, 0, 1, 5);
    b.ci(0, 0, 6, 43, 3, 3, K);
    b.cx(-w + 5, w - 5, -d + 10, d - 4, 43, 51, c);
    b.cx(-w + 7, w - 7, -d + 4, -d + 10, 56, h, c);
    for (const s of [-1, 1]) b.cx(s * (w - 4) - 2, s * (w - 4) + 2, -d + 14, d - 16, 64, 67, K);
  },
  officeh: (b, w, d, h, c) => {
    b.ci(0, 0, 2, 6, w * 0.85, w * 0.3, K, 0, 1, 5);
    b.ci(0, 0, 6, 43, 3, 3, K);
    b.cx(-w + 6, w - 6, -d + 12, d - 4, 43, 51, c);
    // encosto em três partes, com apoio para a lombar, e o apoio da cabeça numa haste
    const topo = h - 26;
    b.cx(-3, 3, -d + 3, -d + 6, 44, h - 12, K);
    b.cx(-w + 9, w - 9, -d + 6, -d + 13, 54, 68, c);
    b.cx(-w + 7, w - 7, -d + 5, -d + 11, 69, topo, c);
    b.cx(-w * 0.46, w * 0.46, -d + 5, -d + 12, h - 19, h, c);
    for (const s of [-1, 1]) {
      b.cx(s * (w - 5) - 1.5, s * (w - 5) + 1.5, -d + 24, -d + 28, 47, 66, K);
      b.cx(s * (w - 5) - 3, s * (w - 5) + 3, -d + 15, d - 18, 66, 69, K);
    }
  },
  lounge: (b, w, d, h, c) => {
    pes(b, w, d, 34, 3);
    b.cx(-w, w, -d + 6, d, 34, 38, c);
    b.cx(-w + 4, w - 4, -d + 8, d - 1, 38, 46, '#e9dcc6');
    b.cx(-w, w, -d, -d + 5, 36, h, c);
    b.cx(-w + 4, w - 4, -d + 5, -d + 14, 46, h - 6, '#e9dcc6');
    for (const s of [-1, 1]) b.cx(s > 0 ? w - 5 : -w, s > 0 ? w : -w + 5, -d, d, 54, 57, c);
  },
  bench: (b, w, d, h, c) => {
    pes(b, w, d, h - 5, 4);
    for (let q = 0; q < 4; q++) b.cx(-w, w, -d + (q * d) / 2 + 0.6, -d + ((q + 1) * d) / 2 - 0.6, h - 5, h, c);
  },
  night: armario(2, 10),
  dress: armario(3),
  shoe: armario(3),
  buffet: (b, w, d, h, c) => {
    pes(b, w, d, 16);
    portas(b, w, d, 16, h, c, 42, K);
  },
  gav: armario(3),
  box: (b, w, d, h, c) => b.cx(-w, w, -d, d, 0, h, c),
  pent: (b, w, d, h, c) => {
    pes(b, w, d, 58, 3, c);
    b.cx(-w, w, -d, d, 58, 76, c);
    b.cx(-w + 2, w - 2, d, d + 0.5, 66, 67, K);
    b.cx(-w * 0.6, w * 0.6, -d, -d + 2, 80, h, c);
    b.cx(-w * 0.6 + 2, w * 0.6 - 2, -d + 2, -d + 2.6, 82, h - 2, '#c3d3e4');
  },
  ward: (b, w, d, h, c) => portas(b, w, d, 0, h, c),
  cabs: (b, w, d, h, c) => portas(b, w, d, 4, h, c, 50),
  cabh: (b, w, d, h, c) => portas(b, w, d, 0, h, c, 42, K),
  gab: (b, w, d, h, c) => portas(b, w, d, 0, h, c, 40, K),
  cab: (b, w, d, h, c) => {
    b.cx(-w + 2, w - 2, -d, d - 5, 0, 9, K);
    portas(b, w, d - 1, 9, h - 4, c, 45, K);
    b.cx(-w, w, -d, d, h - 4, h, '#33363f');
  },
  torre: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h, c);
    b.cx(-w + 3, w - 3, d, d + 1, 78, 130, '#0f1116');
    b.cx(-w + 6, w - 6, d + 1, d + 3, 122, 124, INOX);
    b.cx(-w + 3, w - 3, d, d + 1, 136, 170, '#0f1116');
    b.cx(-w + 1, w - 1, d, d + 0.4, 73, 74, K);
    b.cx(-w + 1, w - 1, d, d + 0.4, 174, 175, K);
  },
  metal: estante(true),
  shelf: estante(false),
  prat: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h, c);
    for (const s of [-1, 1]) b.cx(s * w * 0.7 - 1, s * w * 0.7 + 1, -d, d - 3, -8, 0, K);
    b.ci(-w * 0.5, 0, h, h + 13, 5, 6, '#b9683a');
    for (let q = 0; q < 4; q++)
      b.cx(
        w * 0.1 + q * 5,
        w * 0.1 + q * 5 + 4.4,
        -d + 3,
        d - 4,
        h,
        h + 18 + ((q * 7) % 5),
        ['#a34a35', '#e2d9c4', '#2f4a66', '#4d5a48'][q],
      );
  },
  crib: (b, w, d, h, c) => {
    b.cx(-w + 3, w - 3, -d + 3, d - 3, 30, 42, '#fbfaf7');
    pes(b, w, d, h, 4, c);
    for (const x of [-w, w - 2]) for (let y = -d + 8; y < d - 4; y += 9) b.cx(x, x + 2, y, y + 2, 20, h - 4, c);
    b.cx(-w, w, -d, -d + 3, 20, h, c);
    b.cx(-w, w, d - 3, d, 20, h, c);
  },
  plant: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h * 0.29, w * 0.55, w * 0.8, '#a4602f');
    b.ci(0, 0, h * 0.29, h * 0.3, w * 0.72, w * 0.72, '#2d221b');
    folhas(b, h * 0.3, h * 0.7, w * 1.2, c);
  },
  vaso: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h * 0.4, w * 0.6, w * 0.85, '#6f7074');
    b.ci(0, 0, h * 0.4, h * 0.41, w * 0.78, w * 0.78, '#2d221b');
    b.ci(0, 0, h * 0.4, h * 0.65, 1.6, 1.2, '#6b4632');
    folhas(b, h * 0.5, h * 0.5, w * 1.35, c, 17);
  },
  hort: (b, w, d, h, c) => {
    for (const s of [-1, 1]) b.cx(s * (w - 2) - 2, s * (w - 2) + 2, -d, -d + 3, 0, h, c);
    for (let q = 0; q < 3; q++) {
      const z = h * (0.06 + q * 0.32);
      b.cx(-w, w, -d + 2, d, z, z + 14, c);
      for (let x = -w + 9; x < w - 4; x += 12)
        for (let j = 0; j < 4; j++)
          b.ci(
            x + (j % 2) * 5 - 2,
            (j - 1.5) * 2.5,
            z + 13,
            z + 22 + ((x + j * 7 + 99) % 7),
            3.5,
            0.8,
            ['#4f9a62', '#6fae5e', '#3f7f52'][(j + q) % 3],
            0,
            1,
            6,
          );
    }
  },
  rug: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 1.4, c);
    if (w > 20 && d > 20) {
      b.cx(-w + 8, w - 8, -d + 8, -d + 10, 1.4, 1.7, '#e8e6e0');
      b.cx(-w + 8, w - 8, d - 10, d - 8, 1.4, 1.7, '#e8e6e0');
    }
  },
  fridge: (b, w, d, h, c) => {
    const m = h * 0.68,
      puxador = clara(c) ? K : INOX;
    b.cx(-w, w, -d, d - 3, 3, h, c);
    b.cx(-w + 0.5, w - 0.5, d - 3, d, 4, m, c);
    b.cx(-w + 0.5, w - 0.5, d - 3, d, m + 2, h - 1, c);
    b.cx(-w + 5, -w + 7, d, d + 3, m - 38, m - 6, puxador);
    b.cx(-w + 5, -w + 7, d, d + 3, m + 8, m + 32, puxador);
  },
  stove: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 4, h - 3, c);
    b.cx(-w, w, -d, d, h - 3, h - 1, '#23252c');
    b.cx(-w + 6, w - 6, d, d + 0.6, 22, 62, K);
    b.cx(-w + 6, w - 6, d, d + 3, 66, 68, INOX);
    cooktop(b, w, d, h - 1);
    for (let q = 0; q < 5; q++)
      b.cx(-w + 7 + (q * (2 * w - 16)) / 4.4, -w + 10 + (q * (2 * w - 16)) / 4.4, d, d + 2, 76, 79, K);
  },
  coifa: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 7, c);
    b.cx(-13, 13, -d, -d + 24, 7, h, c);
    b.cx(-w + 6, w - 6, -d + 6, d - 6, -0.5, 0, K);
  },
  micro: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 1, h, c);
    b.cx(-w + 2, w * 0.5, d - 1, d, 4, h - 3, '#2c3140');
    b.cx(w * 0.6, w - 2, d - 1, d, 4, h - 3, '#4a4e5c');
  },
  airf: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h, w, w * 0.82, c, 0, d / w);
    b.cx(-4, 4, d * 0.8, d + 5, h * 0.35, h * 0.48, INOX);
  },
  lavl: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 3, h, c);
    b.cx(-w + 1, w - 1, d - 1, d, 8, h - 13, c);
    b.cx(-w + 1, w - 1, d - 1, d, h - 11, h - 1, K);
    b.cx(-w + 8, w - 8, d, d + 3, h - 19, h - 17, INOX);
  },
  wash: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 3, h, c);
    b.ci(0, 3, h, h + 1, w * 0.68, w * 0.68, '#8b95aa');
    b.cx(-w + 4, w - 4, -d + 2, -d + 10, h, h + 5, '#3b3f52');
  },
  lava2: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 2, h, c);
    b.cx(-w + 2, w - 2, d, d + 0.6, h - 13, h - 3, '#2c3140');
    const n = 20,
      r = w * 0.62,
      z = h * 0.43;
    for (let q = 0; q < n; q++) {
      const s = (q / n) * 2 * Math.PI,
        e = ((q + 1) / n) * 2 * Math.PI;
      b.qd(
        [0, d + 2, z],
        [Math.cos(s) * r, d + 2, z + Math.sin(s) * r],
        [Math.cos(e) * r, d + 2, z + Math.sin(e) * r],
        [0, d + 2, z],
        [0, 1, 0],
        '#1b2030',
      );
      b.qd(
        [Math.cos(s) * r, d, z + Math.sin(s) * r],
        [Math.cos(e) * r, d, z + Math.sin(e) * r],
        [Math.cos(e) * r, d + 2, z + Math.sin(e) * r],
        [Math.cos(s) * r, d + 2, z + Math.sin(s) * r],
        [Math.cos(s), 0, Math.sin(s)],
        INOX,
      );
    }
  },
  varal: (b, w, d, h, c) => {
    for (const s of [-1, 1]) {
      b.cx(s * (w - 2) - 1, s * (w - 2) + 1, -d, d, 0, 2, c);
      b.cx(s * (w - 2) - 0.3, s * (w - 2) + 0.3, -0.3, 0.3, 2, 45, '#c9ccd3');
    }
    for (let y = -d; y <= d; y += d / 3) b.cx(-w, w, y - 0.5, y + 0.5, 0, 1, c);
  },
  tabua: (b, w, d, h, c) => {
    b.cx(-w, w - 12, -d, d, h - 4, h, c);
    b.cx(w - 12, w, -d * 0.5, d * 0.5, h - 4, h, c);
    for (const s of [-1, 1]) {
      b.cx(s * w * 0.55 - 1, s * w * 0.55 + 1, -d, d, 0, 2, K);
      b.cx(s * w * 0.3 - 1, s * w * 0.3 + 1, -1, 1, 0, h - 4, K);
    }
  },
  esp: (b, w, d, h) => {
    b.cx(-w, w, -d, d - 1, 0, h, K);
    b.cx(-w + 1, w - 1, d - 1, d, 1, h - 1, '#c3d3e4');
  },
  espc: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 0, h, c);
    b.cx(-w + 2.5, w - 2.5, d - 1, d, 2.5, h - 2.5, '#c3d3e4');
  },
  espa: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 1, 0, h, c);
    b.cx(-w + 0.6, -0.4, d - 1, d, 1, h - 1, '#c3d3e4');
    b.cx(0.4, w - 0.6, d - 1, d, 1, h - 1, '#c3d3e4');
  },
  toa: (b, w, d, h, c) => {
    b.cx(-w, w, d - 5, d - 3, h - 2, h, K);
    for (const s of [-1, 1]) b.cx(s * (w - 1) - 1, s * (w - 1) + 1, -d, d - 3, h - 2, h, K);
    b.cx(-w * 0.7, w * 0.5, d - 6.5, d - 1.5, 0, h + 0.5, c);
  },
  lix: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h - 3, w * 0.85, w, c, 0, d / w);
    b.ci(0, 0, h - 3, h, w, w * 0.7, K, 0, d / w);
  },
  cesto: (b, w, d, h, c) => {
    b.ci(0, 0, 0, h - 5, w * 0.85, w, c, 0, d / w);
    b.ci(0, 0, h - 5, h, w * 1.04, w * 1.04, '#b98a55', 0, d / w);
  },
  impr: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, h, c);
    b.cx(-w + 6, w - 6, -d + 3, -d + 5, h, h + 14, LOU);
    b.cx(-w + 6, w - 6, d, d + 8, 4, 5, LOU);
  },
  quadro: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d - 0.5, 0, h, c);
    b.cx(-w + 2, w - 2, d - 0.5, d, 2, h - 2, '#ece4d6');
    b.cx(-w * 0.5, w * 0.1, d, d + 0.2, h * 0.2, h * 0.62, '#c4603c');
    b.cx(-w * 0.1, w * 0.55, d, d + 0.3, h * 0.38, h * 0.8, '#2f4a66');
  },
  cartaz: (b, w, d, h, c, i) => {
    const m = Math.min(2, w * 0.1);
    b.cx(-w, w, -d, d - 0.6, 0, h, c);
    b.im(-w + m, w - m, d - 0.5, m, h - m, 'arte' in i ? i.arte : undefined);
    // moldura um pouco à frente da imagem
    b.cx(-w, w, d - 0.6, d, 0, m, c);
    b.cx(-w, w, d - 0.6, d, h - m, h, c);
    b.cx(-w, -w + m, d - 0.6, d, m, h - m, c);
    b.cx(w - m, w, d - 0.6, d, m, h - m, c);
  },
  cort: (b, w, d, h, c) => {
    b.cx(-w, w, -1, 1, h - 2, h, K);
    const n = Math.max(4, Math.round(w / 3.2));
    for (const s of [-1, 1])
      for (let q = 0; q < n * 0.36; q++) {
        const x = s * (w - 3.2 - q * 6.4);
        b.cx(x - 3.2, x + 3.2, q % 2 ? -d * 0.8 : -d * 0.2, q % 2 ? d * 0.2 : d * 0.8, 0, h - 2, c);
      }
  },
  rolo: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, h - 6, h, K);
    b.cx(-w + 1, w - 1, -0.6, 0.6, 2, h - 6, c);
    b.cx(-w + 1, w - 1, -1, 1, 0, 2, K);
  },
  ar: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 4, h, c);
    b.cx(-w + 2, w - 2, -d, d - 3, 0, 4, '#c4cad6');
    b.cx(-w + 4, w - 4, d, d + 0.4, 7, 8, '#8b95aa');
  },
};
for (const t of [
  'qcunha',
  'qvolunt',
  'qesqui',
  'qmaio',
  'qunivos',
  'qenergia',
  'qtrabalho',
  'qcosmos',
  'qtrem',
  'qformas',
  'qnave',
  'qcodigo',
  'qcafe',
  'qatomo',
  'qarcos',
  'qfolha',
  'qmosh',
  'qonze',
  'qriff',
  'qbug',
  'qmeia',
  'qrolo',
  'qmapa',
  'qrelevo',
  'qrosa',
  'qprojeto',
  'qplaca',
  'qesc',
  'qheroi',
  'qpoc',
  'qasfalto',
  'qcavalheiro',
])
  moveis[t] = moveis.cartaz!;
moveis.cortb = moveis.cort!;
