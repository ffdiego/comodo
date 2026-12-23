import type { CameraCorte } from '../cena/camera';
import type { VistaCorte } from '../geometria';
import { esc, num } from '../modelo/texto';
import type { Ponto } from '../modelo/tipos';

/** Peça selecionada: centro, base e topo. */
export interface Destaque {
  centro: Ponto;
  z0: number;
  z1: number;
}
const PAREDE = '#e9ecfb';
const COTA = '#ffd24a';

/** Paredes cortadas, piso, teto e medidas, por cima da vista do corte. Em pixels da tela. */
export function desenharCorte(
  v: VistaCorte,
  H: number,
  camera: CameraCorte,
  l: number,
  a: number,
  sel: Destaque | null,
): string {
  const k = camera.escala(l, a);
  const { p, d } = v.reta;
  const centro = (camera.ct[0] - p[0]) * d[0] + (camera.ct[1] - p[1]) * d[1];
  const X = (s: number) => +(l / 2 + (s - centro) * k).toFixed(1);
  const Y = (z: number) => +(a / 2 - (z - camera.ct[2]) * k).toFixed(1);
  const cheio = (s0: number, s1: number, z0: number, z1: number) =>
    `<rect x="${X(s0)}" y="${Y(z1)}" width="${((s1 - s0) * k).toFixed(1)}" height="${((z1 - z0) * k).toFixed(1)}" fill="${PAREDE}"/>`;
  const texto = (x: number, y: number, t: string, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" ${extra}>${esc(t)}</text>`;
  const linha = (x1: number, y1: number, x2: number, y2: number, traco = 5) => {
    const [ex, ey] = x1 === x2 ? [traco, 0] : [0, traco];
    return `<path d="M${x1} ${y1}L${x2} ${y2}M${x1 - ex} ${y1 - ey}L${x1 + ex} ${y1 + ey}M${x2 - ex} ${y2 - ey}L${x2 + ex} ${y2 + ey}" stroke="${COTA}" stroke-width="1.5" fill="none"/>`;
  };
  let s = cheio(v.ini, v.fim, -10, 0) + cheio(v.ini, v.fim, H, H + 8);
  for (const w of v.paredes) for (const [z0, z1] of w.faixas) s += cheio(w.s - w.larg / 2, w.s + w.larg / 2, z0, z1);

  // largura de cada cômodo embaixo, pé-direito ao lado
  const y = Y(-10) + 20;
  for (const c of v.comodos) {
    const x0 = X(c.ini);
    const x1 = X(c.fim);
    const larg = x1 - x0;
    s += linha(x0, y, x1, y);
    const medida = `${num(c.fim - c.ini)} cm`;
    const m = (x0 + x1) / 2;
    if (larg > c.nome.length * 7.4) s += texto(m, y + 17, c.nome) + texto(m, y + 34, medida, 'font-weight="400"');
    else if (larg > medida.length * 7) s += texto(m, y + 17, medida, 'font-weight="400"');
  }
  const x = X(v.ini) - 18;
  const meio = (Y(0) + Y(H)) / 2;
  s += linha(x, Y(0), x, Y(H)) + texto(x - 13, meio, `${num(H)} cm`, `transform="rotate(-90 ${x - 13} ${meio})"`);

  if (sel) {
    const m = X((sel.centro[0] - p[0]) * d[0] + (sel.centro[1] - p[1]) * d[1]);
    for (const [z0, z1] of [
      [0, sel.z0],
      [sel.z0, sel.z1],
      [sel.z1, H],
    ] as const) {
      if (z1 - z0 < 2) continue;
      const t = `${num(z1 - z0)} cm`;
      const w = t.length * 7.4 + 8;
      const c = (Y(z0) + Y(z1)) / 2;
      s +=
        linha(m, Y(z0), m, Y(z1)) +
        `<rect x="${m + 5}" y="${c - 10}" width="${w}" height="20" rx="4" fill="#10153a"/>` +
        texto(m + 5 + w / 2, c + 1, t);
    }
  }
  return s;
}
