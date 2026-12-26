import type { Geometria, Vao } from '../geometria';
import type { Ponto, Ponto3 } from '../modelo/tipos';
import { azimuteDe, nascerEPor, paraOSol, posicaoDoSol, type Lugar } from './posicao';

/** Topo dos vizinhos que não dizem a altura, em cm. */
export const ALTURA_VIZINHOS = 1500;
/** Barreira em pé, de (x,y) até (x+vx,y+vy), com as faixas de altura que não deixam o sol passar. */
interface Barreira {
  x: number;
  y: number;
  vx: number;
  vy: number;
  faixas: Ponto[];
}
const guardadas = new WeakMap<Geometria, Barreira[]>();

/** Faixas opacas de uma abertura. Vidro deixa passar; porta aberta também. */
function opacas(v: Vao, H: number): Ponto[] {
  const { tipo, h = 212, peitoril = 110, fechada } = v.ab;
  if (tipo === 'guarda') return [];
  if (tipo === 'janela')
    return [
      [0, peitoril],
      [peitoril + h, H],
    ];
  return tipo === 'porta' && fechada ? [[0, H]] : [[h, H]];
}
function barreiras(G: Geometria): Barreira[] {
  let L = guardadas.get(G);
  if (L) return L;
  L = [];
  const linha = (a: Ponto, b: Ponto, faixas: Ponto[]) =>
    L!.push({ x: a[0], y: a[1], vx: b[0] - a[0], vy: b[1] - a[1], faixas });
  const caixa = (x: number, y: number, l: number, p: number, faixa: Ponto) => {
    const c: Ponto[] = [
      [x, y],
      [x + l, y],
      [x + l, y + p],
      [x, y + p],
    ];
    c.forEach((a, k) => linha(a, c[(k + 1) % 4]!, [faixa]));
  };
  // as duas faces da parede contam: sol muito de lado, ou a pino, bate na espessura dela e não entra
  for (const { poly } of G.pecas) poly.forEach((a, k) => linha(a, poly[(k + 1) % 4]!, [[0, G.H]]));
  for (const v of G.vaos) {
    const [a, b, c, d] = v.poly as [Ponto, Ponto, Ponto, Ponto];
    linha(a, b, opacas(v, G.H));
    linha(d, c, opacas(v, G.H));
  }
  for (const b of G.blocos) caixa(b.x, b.y, b.l, b.p, [0, G.H]);
  for (const b of G.P.vizinhos ?? []) caixa(b.x, b.y, b.l, b.p, [b.z ?? -1, b.h ?? ALTURA_VIZINHOS]);
  guardadas.set(G, L);
  return L;
}

/** O sol, na direção s, chega direto a este ponto? Conta paredes, teto, aberturas e vizinhos, mas não os móveis. */
export function bateSol(G: Geometria, [x, y, z]: Ponto3, s: Ponto3): boolean {
  if (s[2] <= 0) return false;
  // onde o raio cruza a altura do teto, ele não pode estar sobre um cômodo
  if (z < G.H) {
    const t = (G.H - z) / s[2];
    if (G.em(x + s[0] * t, y + s[1] * t, 10)) return false; // 10: a laje cobre também a parede
  }
  for (const b of barreiras(G)) {
    const q = s[0] * b.vy - s[1] * b.vx;
    if (Math.abs(q) < 1e-9) continue;
    const ox = b.x - x;
    const oy = b.y - y;
    const t = (ox * b.vy - oy * b.vx) / q;
    const u = (ox * s[1] - oy * s[0]) / q;
    if (t <= 0 || u < 0 || u > 1) continue;
    const alto = z + s[2] * t;
    if (b.faixas.some(([a, c]) => alto >= a && alto <= c)) return false;
  }
  return true;
}

/** Abertura por onde o sol entra, e o lado de fora dela. */
export interface Fachada {
  v: Vao;
  /** cômodo que ela ilumina */
  comodo: string;
  fora: Ponto;
}
/** Janelas, portas de vidro e guarda-corpos que dão para fora, ou para uma varanda. */
export function fachadas(G: Geometria): Fachada[] {
  return G.vaos.flatMap((v) => {
    if (!['janela', 'vidro', 'guarda'].includes(v.ab.tipo)) return [];
    const d = v.e / 2 + 12;
    const em = (k: number) => G.em(v.c[0] + v.n[0] * d * k, v.c[1] + v.n[1] * d * k);
    const [mais, menos] = [em(1), em(-1)];
    const aberto = (c: typeof mais) => !c || c.tipo === 'varanda';
    if (aberto(mais) === aberto(menos) && !!mais === !!menos) return [];
    // o lado de fora é o da rua ou, entre dois cômodos, o da varanda
    const k = !mais ? 1 : !menos ? -1 : aberto(mais) ? 1 : -1;
    const dentro = k > 0 ? menos : mais;
    return dentro ? [{ v, comodo: dentro.nome, fora: [v.n[0] * k, v.n[1] * k] as Ponto }] : [];
  });
}
/** Parte da abertura, de 0 a 1, por onde o sol entra direto. */
export function parteAoSol(G: Geometria, { v, fora }: Fachada, s: Ponto3): number {
  if (s[2] <= 0 || s[0] * fora[0] + s[1] * fora[1] <= 0) return 0;
  const { tipo, h = 212, peitoril = 110 } = v.ab;
  const [z0, z1] = tipo === 'janela' ? [peitoril, peitoril + h] : tipo === 'guarda' ? [0, G.H] : [0, h];
  const d = -v.e / 2 - 1; // por dentro
  let n = 0;
  for (const u of [-0.4, -0.2, 0, 0.2, 0.4])
    for (const q of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const x = v.c[0] + v.u[0] * v.L * u + fora[0] * d;
      const y = v.c[1] + v.u[1] * v.L * u + fora[1] * d;
      if (bateSol(G, [x, y, z0 + (z1 - z0) * q], s)) n++;
    }
  return n / 25;
}

export interface SolNaAbertura extends Fachada {
  /** para onde ela olha */
  azimute: number;
  /** horários com sol direto, em horas do relógio */
  horas: Ponto[];
}
const PASSO = 1 / 12;
/** Quando entra sol direto por cada abertura, em um dia. Vale a partir de um décimo dela. */
export function solDoDia(G: Geometria, dia: number, l: Lugar, norte: number): SolNaAbertura[] {
  const luz = nascerEPor(dia, l) ?? [0, 24];
  const horas: [number, Ponto3][] = [];
  for (let h = Math.ceil(luz[0] / PASSO) * PASSO; h <= luz[1]; h += PASSO) {
    const p = posicaoDoSol(dia, h, l);
    if (p.altura > 0) horas.push([h, paraOSol(p, norte)]);
  }
  return fachadas(G).map((f) => {
    const L: Ponto[] = [];
    for (const [h, s] of horas) {
      if (parteAoSol(G, f, s) < 0.1) continue;
      const u = L.at(-1);
      if (u && h - u[1] < PASSO * 1.5) u[1] = h;
      else L.push([h, h]);
    }
    // relances de menos de dez minutos não contam
    return { ...f, azimute: azimuteDe(f.fora, norte), horas: L.filter(([a, b]) => b - a > PASSO * 1.5) };
  });
}

/** Profundidade de cada faixa de solNoPiso, em cm. */
export const FAIXA_PISO = 4;
/** Onde o sol bate no piso: faixas [x, y, largura]. */
export function solNoPiso(G: Geometria, s: Ponto3, passo = FAIXA_PISO): [number, number, number][] {
  const L: [number, number, number][] = [];
  if (s[2] <= 0) return L;
  for (const c of G.comodos)
    for (const a of c.areas)
      for (let y = a.y; y < a.y + a.p; y += passo) {
        let ini: number | null = null;
        for (let x = a.x; ; x += passo) {
          const fim = x >= a.x + a.l;
          const sol = !fim && bateSol(G, [x + passo / 2, y + passo / 2, 1], s);
          if (sol) ini ??= x;
          else if (ini != null) {
            L.push([ini, y, Math.min(x, a.x + a.l) - ini]);
            ini = null;
          }
          if (fim) break;
        }
      }
  return L;
}
