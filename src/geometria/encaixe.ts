import type { Geometria } from './derivar';
import { RAD } from './poligonos';

export interface Encaixe {
  x: number;
  y: number;
  r: number;
}
// face de parede mais próxima, para o que vai preso nela
export function naParede(G: Geometria, x: number, y: number, d: number, max = 1e9): Encaixe | null {
  let m = max,
    o: Encaixe | null = null;
  for (const p of [...G.pecas, ...G.vaos.filter((v) => v.ab.tipo === 'janela')])
    for (const s of [1, -1]) {
      const t = Math.max(
        Math.min(6, p.L / 2),
        Math.min(p.L - Math.min(6, p.L / 2), (x - p.a[0]) * p.u[0] + (y - p.a[1]) * p.u[1]),
      );
      const fx = p.a[0] + p.u[0] * t + (p.n[0] * s * p.e) / 2,
        fy = p.a[1] + p.u[1] * t + (p.n[1] * s * p.e) / 2;
      const k = Math.hypot(x - fx, y - fy) + (G.em(fx + p.n[0] * s * 6, fy + p.n[1] * s * 6) ? 0 : 1000);
      if (k < m) {
        m = k;
        const nx = p.n[0] * s,
          ny = p.n[1] * s;
        o = {
          x: Math.round((fx + (nx * d) / 2) * 10) / 10,
          y: Math.round((fy + (ny * d) / 2) * 10) / 10,
          r: ((Math.round(Math.atan2(-nx, ny) / RAD) % 360) + 360) % 360,
        };
      }
    }
  return o;
}
