import type { ComodoG, Geometria } from './derivar';
import type { Ponto } from '../modelo/tipos';

/** Lado de uma parede ou shaft que dá para um cômodo. É a unidade de pintura. */
export interface Face {
  /** id da parede ou do shaft */
  dono: string;
  /** id do cômodo, ou '' para o lado de fora */
  comodo: string;
  a: Ponto;
  b: Ponto;
  /** para onde a face está virada */
  n: Ponto;
}
/** Pedaço de um lado: começo, fim (em cm, a partir do ponto inicial) e cômodo da frente. */
export type PedacoDeLado = [number, number, string];

const em = (L: ComodoG[], x: number, y: number, f: number) =>
  L.find((c) => c.areas.some((a) => x >= a.x - f && x <= a.x + a.l + f && y >= a.y - f && y <= a.y + a.p + f));

/** Cômodo em um ponto, na casa inteira. `folga` alcança cômodos desenhados sem encostar na parede. */
export const comodoEm = (G: Geometria, p: Ponto, folga = 0): string =>
  (em(G.casa, ...p, 0) ?? (folga ? em(G.casa, ...p, folga) : undefined))?.id ?? '';

/**
 * Divide o lado que começa em p, segue u por L cm e olha para n, onde muda o cômodo da frente.
 * Uma parede comprida pode dar para a sala e para o banheiro no mesmo lado.
 */
export function dividirLado(G: Geometria, p: Ponto, u: Ponto, L: number, n: Ponto, folga: number): PedacoDeLado[] {
  const o: Ponto = [p[0] + n[0] * 3, p[1] + n[1] * 3];
  const cortes = [0, L];
  for (const c of G.casa)
    for (const a of c.areas)
      for (const f of [0, folga])
        for (const [k, m, M] of [
          [0, a.x - f, a.x + a.l + f],
          [1, a.y - f, a.y + a.p + f],
        ] as const)
          if (Math.abs(u[k]) > 1e-6)
            for (const v of [m, M]) {
              const t = (v - o[k]) / u[k];
              if (t > 0 && t < L) cortes.push(t);
            }
  cortes.sort((x, y) => x - y);
  const r: PedacoDeLado[] = [];
  for (let k = 1; k < cortes.length; k++) {
    const [s, t] = [cortes[k - 1]!, cortes[k]!];
    if (t - s < 0.05) continue;
    const m = (s + t) / 2;
    const id = comodoEm(G, [o[0] + u[0] * m, o[1] + u[1] * m], folga);
    const antes = r.at(-1);
    if (antes?.[2] === id) antes[1] = t;
    else r.push([antes?.[1] ?? 0, t, id]);
  }
  if (r.length) r.at(-1)![1] = L;
  return r;
}
/** Até onde procurar o cômodo na frente de uma parede, sem alcançar o que está atrás dela. */
export const folgaDaParede = (e: number): number => Math.min(10, e + 2);
export const FOLGA_BLOCO = 2;

/** Todas as faces que dá para pintar no que está à mostra. */
export function faces(G: Geometria): Face[] {
  const r: Face[] = [];
  const lado = (dono: string, p: Ponto, u: Ponto, L: number, n: Ponto, folga: number) => {
    const at = (s: number): Ponto => [p[0] + u[0] * s, p[1] + u[1] * s];
    for (const [s, t, comodo] of dividirLado(G, p, u, L, n, folga)) r.push({ dono, comodo, a: at(s), b: at(t), n });
  };
  for (const t of [...G.pecas, ...G.vaos.filter((v) => v.ab.tipo !== 'guarda')])
    for (const m of [1, -1]) {
      const n: Ponto = [t.n[0] * m, t.n[1] * m];
      const h = t.e / 2;
      lado(t.parede.id, [t.a[0] + n[0] * h, t.a[1] + n[1] * h], t.u, t.L, n, folgaDaParede(t.e));
    }
  for (const b of G.blocos) {
    lado(b.id, [b.x, b.y], [1, 0], b.l, [0, -1], FOLGA_BLOCO);
    lado(b.id, [b.x, b.y + b.p], [1, 0], b.l, [0, 1], FOLGA_BLOCO);
    lado(b.id, [b.x, b.y], [0, 1], b.p, [-1, 0], FOLGA_BLOCO);
    lado(b.id, [b.x + b.l, b.y], [0, 1], b.p, [1, 0], FOLGA_BLOCO);
  }
  return r;
}
/** Face mais perto de um ponto da planta, até `alcance` cm. Em cima da parede vale o lado mais próximo. */
export function facePerto(G: Geometria, x: number, y: number, alcance: number): Face | null {
  let melhor: Face | null = null;
  let perto = alcance;
  const aqui = comodoEm(G, [x, y]);
  for (const f of faces(G)) {
    if (aqui && f.comodo !== aqui) continue; // dentro de um cômodo só valem as paredes dele
    const d = distancia([x, y], f.a, f.b);
    if (d < perto) {
      perto = d;
      melhor = f;
    }
  }
  return melhor;
}
/** Ponto do segmento ab mais perto de p. */
export function maisPerto(p: Ponto, a: Ponto, b: Ponto): Ponto {
  const d: Ponto = [b[0] - a[0], b[1] - a[1]];
  const q = d[0] * d[0] + d[1] * d[1];
  const t = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / q)) : 0;
  return [a[0] + d[0] * t, a[1] + d[1] * t];
}
export function distancia(p: Ponto, a: Ponto, b: Ponto): number {
  const q = maisPerto(p, a, b);
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
}
