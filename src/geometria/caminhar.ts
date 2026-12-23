import { T } from '../catalogo';
import type { Item, Peca, Poligono, Ponto } from '../modelo/tipos';
import { base } from './apoio';
import type { ComodoG, Geometria, Seg } from './derivar';
import { distancia, maisPerto } from './faces';
import { dentro, poly } from './poligonos';

/** Meia largura de quem anda. Passa em portas de 60 cm. */
export const CORPO = 18;
type Linha = [Ponto, Ponto];

const lados = (p: Poligono): Linha[] => p.map((a, k) => [a, p[(k + 1) % p.length]!]);
/** Móveis e louças que ocupam o chão. Tapetes, quadros e o que fica no alto não contam. */
const noChao = (G: Geometria, itens: Item[], alturaMinima: number): Poligono[] =>
  ([...itens, ...G.P.fixos] as Peca[])
    .filter((i) => {
      const t = T[i.t];
      if (!t || !['moveis', 'fixo'].includes(t.mod) || /[px]/.test(t.f)) return false;
      const z = base(i, itens, G.P.fixos);
      return z < 150 && z + (i.h || t.h) >= alturaMinima;
    })
    .map((i) => poly(i));

/** O que barra quem anda: paredes, janelas, guarda-corpo, portas fechadas e móveis altos. */
export function obstaculos(G: Geometria, itens: Item[]): Linha[] {
  const r: Linha[] = G.segs.map((s: Seg) => [
    [s[0], s[1]],
    [s[0] + s[2], s[1] + s[3]],
  ]);
  for (const v of G.vaos) if (v.ab.tipo === 'guarda') r.push(...lados(v.poly));
  for (const p of noChao(G, itens, 120)) r.push(...lados(p));
  return r;
}
const livre = (p: Ponto, L: Linha[], r: number) => L.every(([a, b]) => distancia(p, a, b) >= r - 0.01);

/** Anda de p por (dx, dy), escorregando no que estiver na frente. */
export function andar(p: Ponto, dx: number, dy: number, L: Linha[]): Ponto {
  const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  let atual = p;
  for (let k = 0; k < passos; k++) {
    let q: Ponto = [atual[0] + dx / passos, atual[1] + dy / passos];
    for (let volta = 0; volta < 4; volta++)
      for (const [a, b] of L) {
        const m = maisPerto(q, a, b);
        const d = Math.hypot(q[0] - m[0], q[1] - m[1]);
        if (d >= CORPO || d < 1e-6) continue;
        q = [m[0] + ((q[0] - m[0]) / d) * CORPO, m[1] + ((q[1] - m[1]) / d) * CORPO];
      }
    // apertado demais: fica onde estava, a não ser que já estivesse preso (um móvel foi posto em cima)
    if (!livre(q, L, CORPO - 1) && livre(atual, L, CORPO - 1)) return atual;
    atual = q;
  }
  return atual;
}

/** Lugar livre para começar em um cômodo, e a direção em que se vê mais dele. */
export function entrada(G: Geometria, itens: Item[], c: ComodoG): { p: Ponto; olha: Ponto } {
  const L = obstaculos(G, itens);
  const moveis = noChao(G, itens, 0);
  for (const m of moveis) L.push(...lados(m));
  let p = c.centro;
  let nota = -Infinity;
  for (const a of c.areas)
    for (let x = a.x + 20; x <= a.x + a.l - 20; x += 15)
      for (let y = a.y + 20; y <= a.y + a.p - 20; y += 15) {
        const folga = Math.min(45, ...L.map(([s, t]) => distancia([x, y], s, t)));
        const v =
          folga * 10 -
          Math.hypot(x - c.centro[0], y - c.centro[1]) -
          (moveis.some((m) => dentro(x, y, m)) || folga < CORPO ? 1000 : 0);
        if (v > nota) {
          nota = v;
          p = [x, y];
        }
      }
  const cantos = c.areas.flatMap((a): Ponto[] => [
    [a.x, a.y],
    [a.x + a.l, a.y],
    [a.x, a.y + a.p],
    [a.x + a.l, a.y + a.p],
  ]);
  const longe = (q: Ponto) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const q = cantos.sort((a, b) => longe(b) - longe(a))[0] ?? [p[0], p[1] - 1];
  const d = longe(q) || 1;
  return { p, olha: [(q[0] - p[0]) / d, (q[1] - p[1]) / d] };
}
