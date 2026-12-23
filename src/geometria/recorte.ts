import type { Corte, Item, Peca, Ponto } from '../modelo/tipos';
import { marcarFora, type ComodoG, type Geometria, type Trecho } from './derivar';
import { RAD, bb, ret } from './poligonos';

/** Reta do corte: passa por p, corre para a direita de quem olha (d) e olha para n. */
export interface Reta {
  p: Ponto;
  d: Ponto;
  n: Ponto;
}
/** Parede cortada: posição ao longo da reta, largura e faixas de altura cheias. */
export interface ParedeCortada {
  s: number;
  larg: number;
  faixas: [number, number][];
}
export interface VistaCorte {
  reta: Reta;
  /** começo e fim da vista, ao longo da reta */
  ini: number;
  fim: number;
  paredes: ParedeCortada[];
  /** cômodos atravessados, com o trecho interno de cada um */
  comodos: { nome: string; ini: number; fim: number }[];
}
/** A parte da casa que aparece: a geometria e as peças que ficaram. */
export interface Visao {
  G: Geometria;
  itens: Item[];
  /** luminárias fora da vista que ainda clareiam o que aparece */
  soLuz: Item[];
  corte?: VistaCorte;
}

type Trechinho = [number, number];
const ao = (q: Ponto, r: Reta) => (q[0] - r.p[0]) * r.d[0] + (q[1] - r.p[1]) * r.d[1];
/** Distância à frente da reta. Negativa = atrás de quem olha. */
const frente = (q: Ponto, r: Reta) => (q[0] - r.p[0]) * r.n[0] + (q[1] - r.p[1]) * r.n[1];

/** Trecho [t0,t1] de uma reta (p + d·t) dentro de um retângulo. */
function noRetangulo(p: Ponto, d: Ponto, x0: number, y0: number, x1: number, y1: number): Trechinho | null {
  let a = -1e6;
  let b = 1e6;
  for (const [o, v, m, M] of [
    [p[0], d[0], x0, x1],
    [p[1], d[1], y0, y1],
  ] as const) {
    if (Math.abs(v) < 1e-9) {
      if (o < m || o > M) return null;
      continue;
    }
    const q = (m - o) / v;
    const r = (M - o) / v;
    a = Math.max(a, Math.min(q, r));
    b = Math.min(b, Math.max(q, r));
  }
  return b - a > 0.01 ? [a, b] : null;
}
function juntar(L: Trechinho[]): Trechinho[] {
  const r: Trechinho[] = [];
  for (const [a, b] of L.sort((p, q) => p[0] - q[0])) {
    const u = r.at(-1);
    if (u && a <= u[1] + 0.5) u[1] = Math.max(u[1], b);
    else r.push([a, b]);
  }
  return r;
}
/** Encurta um trecho de parede para [a,b], medidos a partir do começo dele. */
function encurtar<X extends Trecho>(t: X, a: number, b: number): X {
  const at = (s: number, o = 0): Ponto => [t.a[0] + t.u[0] * s + t.n[0] * o, t.a[1] + t.u[1] * s + t.n[1] * o];
  const h = t.e / 2;
  return {
    ...t,
    a: at(a),
    b: at(b),
    c: at((a + b) / 2),
    L: b - a,
    ini: t.ini + a,
    fim: t.ini + b,
    poly: [at(a, -h), at(b, -h), at(b, h), at(a, h)],
  };
}
/** Pedaços de parede que encostam nos cômodos escolhidos. */
const encostados = <X extends Trecho>(L: X[], comodos: ComodoG[]): X[] =>
  L.flatMap((t) => {
    const f = t.e + 2;
    const partes = comodos.flatMap((c) =>
      c.areas.flatMap((q) => {
        const r = noRetangulo(t.a, t.u, q.x - f, q.y - f, q.x + q.l + f, q.y + q.p + f);
        if (!r) return [];
        const p: Trechinho = [Math.max(0, r[0]), Math.min(t.L, r[1])];
        return p[1] - p[0] > 1 ? [p] : [];
      }),
    );
    return juntar(partes).map(([a, b]) => encurtar(t, a, b));
  });
/** Pedaços de parede à frente da reta. */
const aFrente = <X extends Trecho>(L: X[], r: Reta): X[] =>
  L.flatMap((t) => {
    const f0 = frente(t.a, r);
    const f1 = frente(t.b, r);
    if (f0 >= 0 && f1 >= 0) return [t];
    if (f0 <= 0 && f1 <= 0) return [];
    const m = (t.L * f0) / (f0 - f1);
    const [a, b] = f0 > 0 ? [0, m] : [m, t.L];
    return b - a > 1 ? [encurtar(t, a, b)] : [];
  });

/** Cômodo de uma peça. As de parede contam pelo lado para onde estão viradas. */
export function comodoDaPeca(G: Geometria, i: Peca): ComodoG | undefined {
  const f = i.d / 2 + 5;
  const a = i.r * RAD;
  return G.em(i.x, i.y) ?? G.em(i.x - Math.sin(a) * f, i.y + Math.cos(a) * f) ?? G.comodo(i.x, i.y);
}

/** Geometria só com os cômodos escolhidos. A luz continua parando nas paredes da casa inteira. */
function reduzir(G: Geometria, comodos: ComodoG[], r?: Reta): Geometria {
  const todos = comodos.length === G.comodos.length;
  let pecas = todos ? G.pecas.map((t) => ({ ...t })) : encostados(G.pecas, comodos);
  let vaos = todos ? G.vaos.map((t) => ({ ...t })) : encostados(G.vaos, comodos);
  if (r) {
    pecas = aFrente(pecas, r);
    vaos = aFrente(vaos, r);
  }
  const perto = (b: { x: number; y: number; l: number; p: number }) =>
    (todos ||
      comodos.some((c) =>
        c.areas.some((a) => b.x < a.x + a.l + 2 && b.x + b.l > a.x - 2 && b.y < a.y + a.p + 2 && b.y + b.p > a.y - 2),
      )) &&
    (!r || frente([b.x + b.l / 2, b.y + b.p / 2], r) > 0);
  const ids = new Set(comodos.map((c) => c.id));
  const fica = (c: ComodoG | undefined) => (c && ids.has(c.id) ? c : undefined);
  const em: Geometria['em'] = (x, y, f) => {
    const p = f ?? 0;
    return comodos.find((c) =>
      c.areas.some((a) => x >= a.x - p && x <= a.x + a.l + p && y >= a.y - p && y <= a.y + a.p + p),
    );
  };
  for (const v of vaos) {
    // folha que abre para um lugar escondido aparece fechada
    if (!v.porta) continue;
    const { eixo, aberta } = v.porta;
    const m: Ponto = [(eixo[0] + aberta[0]) / 2, (eixo[1] + aberta[1]) / 2];
    if ((!todos && !em(...m)) || (r && frente(m, r) < 0)) v.ab = { ...v.ab, fechada: true };
  }
  marcarFora([...pecas, ...vaos], em);
  const blocos = G.blocos.filter(perto);
  const pts = [...pecas, ...vaos, ...blocos].flatMap((t) => t.poly);
  for (const c of comodos) for (const a of c.areas) pts.push(...ret(a.x, a.y, a.l, a.p));
  return {
    ...G,
    pecas,
    vaos,
    blocos,
    sancas: G.sancas.filter(perto),
    comodos,
    caixa: pts.length ? bb(pts) : G.caixa,
    em,
    comodo: (x, y) => fica(G.comodo(x, y)),
    P: {
      ...G.P,
      fixos: G.P.fixos.filter((i) => (todos || fica(comodoDaPeca(G, i))) && (!r || frente([i.x, i.y], r) > 0)),
    },
  };
}

/** Mostra só um cômodo. `sempre` é a peça selecionada, que não some se for arrastada para fora. */
export function isolar(G: Geometria, itens: Item[], id: string, sempre: string | null = null): Visao {
  const c = G.comodos.find((r) => r.id === id);
  if (!c) return { G, itens, soLuz: [] };
  return {
    G: reduzir(G, [c]),
    itens: itens.filter((i) => i.id === sempre || comodoDaPeca(G, i)?.id === id),
    soLuz: [],
  };
}

export function retaDoCorte(c: Corte): Reta {
  const L = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1;
  const m = c.lado === -1 ? -1 : 1;
  // com y para baixo, quem olha para n tem à direita o vetor (-ny, nx)
  const n: Ponto = [((c.y2 - c.y1) / L) * m, (-(c.x2 - c.x1) / L) * m];
  return { p: [c.x1, c.y1], d: [-n[1], n[0]], n };
}
/** Faixas cheias de uma parede no ponto do corte, descontando portas e janelas. */
function faixas(G: Geometria, t: Trecho & { ab?: { tipo: string; h?: number; peitoril?: number } }): Trechinho[] {
  const o = t.ab;
  if (!o) return [[0, G.H]];
  const h = o.h || 212;
  if (o.tipo === 'guarda') return [[0, h]];
  const p = o.tipo === 'janela' ? (o.peitoril ?? 110) : 0;
  return (
    [
      [0, p],
      [p + h, G.H],
    ] as Trechinho[]
  ).filter(([a, b]) => b - a > 0.5);
}

/**
 * Vista de um corte. Mostra por inteiro os cômodos que a linha atravessa, do corte até a parede do fundo.
 * Uma linha fora da casa mostra a fachada.
 */
export function cortar(G: Geometria, itens: Item[], c: Corte): Visao {
  const reta = retaDoCorte(c);
  const lados = [ao([c.x1, c.y1], reta), ao([c.x2, c.y2], reta)].sort((a, b) => a - b) as Trechinho;
  const dentro = (q: ComodoG): Trechinho[] =>
    juntar(
      q.areas.flatMap((a) => {
        const t = noRetangulo(reta.p, reta.d, a.x, a.y, a.x + a.l, a.y + a.p);
        return t ? [t] : [];
      }),
    );
  // um esbarrão de poucos centímetros não conta como atravessar
  const cruzados = G.comodos.filter((q) =>
    dentro(q).some(([a, b]) => Math.min(b, lados[1]) - Math.max(a, lados[0]) > 12),
  );
  const lista = cruzados.length ? cruzados : G.comodos;
  const antes = lista.length === G.comodos.length ? G : reduzir(G, lista);
  const R = reduzir(G, lista, reta);

  const paredes: ParedeCortada[] = [];
  for (const t of [...antes.pecas, ...antes.vaos]) {
    const f0 = frente(t.a, reta);
    const f1 = frente(t.b, reta);
    if (f0 * f1 > 0 || Math.abs(f0 - f1) < 1) continue; // não cruza, ou é paralela
    const k = f0 / (f0 - f1);
    paredes.push({
      s: ao([t.a[0] + (t.b[0] - t.a[0]) * k, t.a[1] + (t.b[1] - t.a[1]) * k], reta),
      larg: t.e / Math.max(0.2, Math.abs(t.u[0] * reta.n[0] + t.u[1] * reta.n[1])),
      faixas: faixas(G, t),
    });
  }
  const k = [...R.pecas, ...R.vaos, ...R.blocos].flatMap((t) => t.poly).map((q) => ao(q, reta));
  for (const p of paredes) k.push(p.s - p.larg / 2, p.s + p.larg / 2);
  if (!k.length) k.push(...lados);
  const meus = itens.filter((i) => !cruzados.length || lista.includes(comodoDaPeca(G, i)!));
  return {
    G: R,
    itens: meus.filter((i) => frente([i.x, i.y], reta) > 0),
    soLuz: meus.filter((i) => frente([i.x, i.y], reta) <= 0),
    corte: {
      reta,
      ini: Math.min(...k),
      fim: Math.max(...k),
      paredes,
      comodos: cruzados
        .flatMap((q) => dentro(q).map(([ini, fim]) => ({ nome: q.nome, ini, fim })))
        .sort((a, b) => a.ini - b.ini),
    },
  };
}
