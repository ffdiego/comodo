import { CHAPA, vaosDoArmario } from '../../modelo/marcenaria';
import { divisoes, rodape } from '../pecas';
import { INOX, K } from './partes';
import type { Modelo } from './pincel';

const escurecer = (h: string, k: number) =>
  '#' +
  [1, 3, 5]
    .map((j) =>
      Math.round(parseInt(h.slice(j, j + 2), 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

/** Caixa com as divisões do item: chapas por dentro e portas na frente. */
const armario: Modelo = (b, w, d, h, c, i) => {
  const m = CHAPA / 2;
  const dentro = escurecer(c, 0.62);
  const pe = rodape(i);
  if (pe) b.cx(-w + 1, w - 1, -d, d - 6, 0, pe, K);
  b.cx(-w, w, -d, -d + 1, pe, h, dentro);
  b.cx(-w, w, -d + 1, d - 2, pe, pe + CHAPA, dentro);
  b.cx(-w, w, -d + 1, d - 2, h - CHAPA, h, dentro);
  b.cx(-w, -w + CHAPA, -d + 1, d - 2, pe + CHAPA, h - CHAPA, dentro);
  b.cx(w - CHAPA, w, -d + 1, d - 2, pe + CHAPA, h - CHAPA, dentro);
  for (const q of vaosDoArmario(divisoes(i), 2 * w, h, pe)) {
    const x0 = q.x0 - w;
    const x1 = q.x1 - w;
    const { z0, z1 } = q;
    if (q.c && !q.k) b.cx(x0 - m, x0 + m, -d + 1, d - 2, pe + CHAPA, h - CHAPA, c);
    if (q.k) b.cx(x0 + m, x1 - m, -d + 1, d - 2, z1 - m, z1 + m, c);
    if (q.v.f !== 'porta') continue;
    const folhas = x1 - x0 > 60 ? 2 : 1;
    const l = (x1 - x0) / folhas;
    const puxador = Math.min(16, (z1 - z0) * 0.3);
    // puxador perto da mão: embaixo no aéreo, em cima no balcão, a 1 m do piso na porta alta
    const zp = pe && z0 < 110 ? Math.max(z0 + 4, Math.min(100, z1 - puxador - 4)) : z0 + 4;
    for (let k = 0; k < folhas; k++) {
      const a = x0 + k * l;
      b.cx(a + 0.3, a + l - 0.3, d - 2, d, z0 + 0.3, z1 - 0.3, c);
      const x = k ? a + 3 : a + l - 4.2;
      b.cx(x, x + 1.2, d, d + 2, zp, zp + puxador, K);
    }
  }
};

export const marcenaria: Record<string, Modelo> = {
  mbal: armario,
  maer: armario,
  mrou: armario,
  mest: armario,
  pedra: (b, w, d, h, c) => b.cx(-w, w, -d, d, 0, h, c, -1),
  cook: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 1, c);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const [cx, cy] = [x * w * 0.5, y * d * 0.42 - d * 0.14];
        b.ci(cx, cy, 1, 2.4, 4.5, 3.6, INOX);
        b.cx(cx - 9, cx + 9, cy - 0.6, cy + 0.6, 3.4, h, K);
        b.cx(cx - 0.6, cx + 0.6, cy - 8, cy + 8, 3.4, h, K);
        for (const s of [-1, 1]) b.cx(cx + s * 8.4 - 0.6, cx + s * 8.4 + 0.6, cy - 0.6, cy + 0.6, 1, 3.4, K);
      }
    for (let k = -1.5; k < 2; k++) b.ci(k * 6, d - 4, 1, 3, 1.7, 1.5, INOX);
  },
  cuba: (b, w, d, h, c) => {
    const fundo = -d + 7;
    b.cx(-w, w, fundo, d, 0, 0.6, c);
    b.cx(-w + 2, w - 2, fundo + 2, d - 2, 0.6, 0.8, '#6d727c');
    b.ci(0, fundo / 2 + d / 2, 0.8, 1, 3, 3, K);
    b.ci(0, -d + 3, 0, h, 1.5, 1.2, K);
    b.cx(-1, 1, -d + 3, -d + 20, h - 2, h, K);
    b.cx(-0.9, 0.9, -d + 18, -d + 20, h - 5, h - 2, K);
  },
  vdiv: (b, w, d, h, c) => {
    b.vd(-w, w, 0, 0, 2, h - 2);
    const e = Math.max(d, 1);
    b.cx(-w, w, -e, e, 0, 2, c);
    b.cx(-w, w, -e, e, h - 2, h, c);
    for (const s of [-1, 1]) b.cx(s * (w - 1) - 1, s * (w - 1) + 1, -e, e, 2, h - 2, c);
  },
  boxv: (b, w, d, h, c) => {
    b.cx(-w, w, -d, d, 0, 1.5, c);
    b.cx(-w, w, -d, d, h - 4, h, c);
    for (const s of [-1, 1]) b.cx(s * (w - 1) - 1, s * (w - 1) + 1, -d, d, 1.5, h - 4, c);
    // folha fixa atrás, folha de correr na frente
    b.vd(-w + 2, w * 0.06, -d * 0.5, -d * 0.5, 1.5, h - 4);
    b.vd(-w * 0.06, w - 2, d * 0.5, d * 0.5, 1.5, h - 4);
    b.cx(w * 0.02, w * 0.02 + 1.5, d * 0.5, d + 3, h * 0.45, h * 0.62, c);
  },
};
