import type { Geometria } from '../geometria';
import type { Ponto, Ponto3 } from '../modelo/tipos';
import { posicaoDoSol, paraOSol, type Lugar } from '../sol/posicao';
import type { DiaTipo } from './clima';

/** Sol em um passo do dia. */
export interface Instante {
  /** vetor que aponta para o sol, ou null à noite */
  v: Ponto3 | null;
  /** W/m² de frente para o sol, do céu no chão, e total no chão */
  direto: number;
  difuso: number;
  global: number;
}
/** Quanto sol faz em cada passo de um dia típico, pelas horas de sol (Ångström e Erbs). */
export function solDoDia(d: DiaTipo, l: Lugar, norte: number, passos: number): Instante[] {
  const extra = 1367 * (1 + 0.033 * Math.cos((2 * Math.PI * d.dia) / 365));
  const pos = Array.from({ length: passos }, (_, k) => posicaoDoSol(d.dia, ((k + 0.5) * 24) / passos, l));
  const claras = (pos.filter((p) => p.altura > 0).length * 24) / passos || 1;
  const kt = 0.25 + 0.5 * Math.min(1, d.sol / claras);
  const fd = Math.min(1, 1 + 0.2832 * kt - 2.5557 * kt ** 2 + 0.8448 * kt ** 3);
  return pos.map((p) => {
    if (p.altura <= 0) return { v: null, direto: 0, difuso: 0, global: 0 };
    const s = Math.sin((p.altura * Math.PI) / 180);
    const global = extra * s * kt;
    const difuso = global * fd;
    // com o sol rente ao horizonte o ar filtra quase tudo
    return { v: paraOSol(p, norte), direto: (global - difuso) / Math.max(s, 0.1), difuso, global };
  });
}

/**
 * O sol chega a este ponto da fachada? Param o sol as paredes, o guarda-corpo até a altura dele, o teto da varanda e
 * as partes vizinhas do prédio. As paredes valem em qualquer altura, porque o prédio continua para cima.
 */
export function bateSol(G: Geometria, [x, y]: Ponto, z: number, [vx, vy, vz]: Ponto3): boolean {
  const c = Math.hypot(vx, vy);
  if (c < 1e-6) return !G.casa.some((q) => q.areas.some((a) => x > a.x && x < a.x + a.l && y > a.y && y < a.y + a.p));
  const [dx, dy, sobe] = [vx / c, vy / c, vz / c];
  /** a que distância a direção cruza um contorno, ou null */
  const cruza = (p: Ponto[]): number | null => {
    let m: number | null = null;
    p.forEach((a, k) => {
      const b = p[(k + 1) % p.length]!;
      const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
      const q = dx * ey - dy * ex;
      if (Math.abs(q) < 1e-9) return;
      const t = ((a[0] - x) * ey - (a[1] - y) * ex) / q;
      const u = ((a[0] - x) * dy - (a[1] - y) * dx) / q;
      if (t > 0.5 && u >= 0 && u <= 1 && (m == null || t < m)) m = t;
    });
    return m;
  };
  for (const t of [...G.pecas, ...G.blocos]) if (cruza(t.poly) != null) return false;
  for (const v of G.vaos) {
    const t = cruza(v.poly);
    if (t != null && (v.ab.tipo !== 'guarda' || z + t * sobe < (v.ab.h ?? 108))) return false;
  }
  for (const b of G.P.vizinhos ?? [])
    if (
      cruza([
        [b.x, b.y],
        [b.x + b.l, b.y],
        [b.x + b.l, b.y + b.p],
        [b.x, b.y + b.p],
      ]) != null
    )
      return false;
  // teto da varanda: onde a direção passa da altura do pé-direito
  const s = (G.H - z) / sobe;
  return !G.em(x + dx * s, y + dy * s);
}
