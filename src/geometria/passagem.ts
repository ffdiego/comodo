import { T } from '../catalogo';
import type { Caixa, Item, Peca, Poligono, Ponto } from '../modelo/tipos';
import { base, trocadas } from './apoio';
import type { ComodoG, Geometria } from './derivar';
import { distancia, maisPerto } from './faces';
import { RAD, bb, dentro, poly } from './poligonos';
import { comodoDaPeca } from './recorte';

/** Lado do quadradinho em que o piso é dividido, em cm. */
const PASSO = 2.5;
/** Abertura menor que isto não é passagem. */
const VAO_MINIMO = 40;
/** O que se usa pela frente, inteira: precisa dar para chegar às duas metades. */
const PELAS_DUAS_METADES = ['ward', 'mrou'];
/** O que se usa pela frente. */
const PELA_FRENTE = [
  ...['sofa', 'sofa3', 'sofal', 'sofabed', 'chest', 'sofap', 'arm', 'armp', 'chesp', 'cine'],
  ...['fridge', 'stove', 'wash', 'lava2', 'fxpia', 'fxtan', 'fxlav', 'fxvas', 'fxbox'],
];
/** O que se usa por qualquer lado. */
const POR_QUALQUER_LADO = ['bed', 'queen', 'single', 'cbai', 'palet', 'office', 'officeh'];

type Linha = [Ponto, Ponto];
interface Obstaculo {
  nome: string;
  linhas: Linha[];
  /** caixa em volta */
  b: Caixa;
}
export interface Passagem {
  /** largura do lugar mais apertado do caminho, em cm. 0 = não dá para chegar a `fechado` */
  cm: number;
  /** as duas coisas que apertam o caminho. '' é parede */
  entre: [string, string];
  /** onde ele fica, de um lado ao outro */
  linha: Linha;
  fechado?: string;
}
export interface Circulacao {
  /** null quando não há aonde ir */
  passagem: Passagem | null;
  /** m² de piso sem móvel em cima */
  livre: number;
}

/** Fila em que sai primeiro o de maior valor. */
class Fila {
  private L: [number, number][] = [];
  por(k: number, v: number): void {
    const { L } = this;
    let i = L.length;
    L.push([k, v]);
    for (let p = (i - 1) >> 1; i && L[p]![1] < v; p = (i - 1) >> 1) {
      [L[i], L[p]] = [L[p]!, L[i]!];
      i = p;
    }
  }
  tirar(): number | undefined {
    const { L } = this;
    const [topo, fim] = [L[0], L.pop()];
    if (L.length) {
      L[0] = fim!;
      for (let i = 0; ;) {
        let m = i;
        for (const f of [2 * i + 1, 2 * i + 2]) if (f < L.length && L[f]![1] > L[m]![1]) m = f;
        if (m === i) break;
        [L[i], L[m]] = [L[m]!, L[i]!];
        i = m;
      }
    }
    return topo?.[0];
  }
}

const lados = (p: Poligono): Linha[] => p.map((a, k) => [a, p[(k + 1) % p.length]!]);

/** Separa o contorno do cômodo em parede e em passagem: portas, vãos e o lado aberto para outro cômodo. */
function contorno(G: Geometria, c: ComodoG): { paredes: Linha[]; passagens: { nome: string; linha: Linha }[] } {
  const paredes: Linha[] = [];
  const passagens: { nome: string; linha: Linha }[] = [];
  const cheio = [...G.pecas, ...G.blocos];
  const portas = G.vaos.filter((v) => ['porta', 'vao', 'vidro'].includes(v.ab.tipo));
  /** '-' dentro do próprio cômodo, '' parede, ou o nome da passagem */
  const tipo = (x: number, y: number): string => {
    if (c.areas.some((a) => x > a.x && x < a.x + a.l && y > a.y && y < a.y + a.p)) return '-';
    if (cheio.some((t) => dentro(x, y, t.poly))) return '';
    const porta = portas.find((v) => dentro(x, y, v.poly));
    if (porta) return porta.ab.nome || 'porta';
    return (
      G.casa.find((q) => q.id !== c.id && q.areas.some((a) => x > a.x && x < a.x + a.l && y > a.y && y < a.y + a.p))
        ?.nome ?? ''
    );
  };
  for (const a of c.areas)
    for (const [p, u, L, n] of [
      [[a.x, a.y], [1, 0], a.l, [0, -1]],
      [[a.x, a.y + a.p], [1, 0], a.l, [0, 1]],
      [[a.x, a.y], [0, 1], a.p, [-1, 0]],
      [[a.x + a.l, a.y], [0, 1], a.p, [1, 0]],
    ] as [Ponto, Ponto, number, Ponto][]) {
      const at = (s: number, fora = 0): Ponto => [p[0] + u[0] * s + n[0] * fora, p[1] + u[1] * s + n[1] * fora];
      let ini = 0;
      let antes: string | null = null;
      const fechar = (fim: number) => {
        if (antes == null || antes === '-') return;
        const linha: Linha = [at(ini), at(fim)];
        if (antes && fim - ini >= VAO_MINIMO) passagens.push({ nome: antes, linha });
        else paredes.push(linha);
      };
      for (let s = 0; s < L; s++) {
        const t = tipo(...at(Math.min(s + 0.5, L), 3));
        if (t === antes) continue;
        fechar(s);
        [ini, antes] = [s, t];
      }
      fechar(L);
    }
  return { paredes, passagens };
}

/** Móveis e louças que ocupam o chão do cômodo. */
function noChao(G: Geometria, c: ComodoG, itens: Item[]): Peca[] {
  const novas = trocadas(itens, G.P.fixos);
  const fixos = G.P.fixos.filter((i) => !novas.has(i.id) && comodoDaPeca(G, i)?.id === c.id);
  return [...itens, ...fixos].filter((i: Peca) => {
    const t = T[i.t];
    if (!t || !['moveis', 'fixo'].includes(t.mod) || /[px]/.test(t.f) || i.t === 'fxbox') return false;
    if (t.f.includes('w') && i.d <= 12) return false; // quadro, TV e o que mais fica rente à parede
    const z = base(i, itens, G.P.fixos);
    return z < 150 && z + (i.h || t.h) > 5;
  });
}

/** Lados em que uma peça é usada. Vazio = ninguém precisa chegar a ela. */
function usos(i: Peca): Linha[][] {
  if (POR_QUALQUER_LADO.includes(i.t)) return [lados(poly(i))];
  const duas = PELAS_DUAS_METADES.includes(i.t);
  if (!duas && !PELA_FRENTE.includes(i.t)) return [];
  const [c, s] = [Math.cos(i.r * RAD), Math.sin(i.r * RAD)];
  const at = (x: number): Ponto => [i.x + (x * c - (i.d / 2) * s), i.y + (x * s + (i.d / 2) * c)];
  const w = i.w / 2;
  return duas ? [[[at(-w), at(0)]], [[at(0), at(w)]]] : [[[at(-w), at(w)]]];
}

/**
 * O lugar mais apertado do caminho que liga as passagens do cômodo e o que se usa nele: cama, sofá, guarda-roupa,
 * cadeira da mesa de trabalho, geladeira, louças. É a largura do maior círculo que faz todo o caminho e encosta em cada
 * um. As cadeiras contam onde estão desenhadas, e as folhas das portas não contam.
 */
export function circular(G: Geometria, c: ComodoG, itens: Item[]): Circulacao {
  const { paredes, passagens } = contorno(G, c);
  const [x0, y0, x1, y1] = c.caixa;
  const perto = (p: Poligono) => {
    const b = bb(p);
    return b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0;
  };
  const moveis = noChao(G, c, itens);
  const cheios = [
    ...[...G.pecas, ...G.blocos].filter((t) => perto(t.poly)).map((t) => ({ nome: '', p: t.poly })),
    ...moveis.map((i) => ({ nome: i.n, p: poly(i) })),
  ];
  const obstaculos: Obstaculo[] = [
    ...paredes.map((l) => ({ nome: '', linhas: [l], b: bb(l) })),
    ...cheios.map(({ nome, p }) => ({ nome, linhas: lados(p), b: bb(p) })),
  ];

  const nx = Math.ceil((x1 - x0) / PASSO);
  const ny = Math.ceil((y1 - y0) / PASSO);
  const centro = (k: number): Ponto => [x0 + ((k % nx) + 0.5) * PASSO, y0 + (Math.floor(k / nx) + 0.5) * PASSO];
  /** distância até o obstáculo mais perto; 0 = ocupado ou fora */
  const D = new Float32Array(nx * ny);
  let livre = 0;
  for (let k = 0; k < D.length; k++) {
    const q = centro(k);
    if (!c.areas.some((a) => q[0] > a.x && q[0] < a.x + a.l && q[1] > a.y && q[1] < a.y + a.p)) continue;
    if (cheios.some((o) => dentro(...q, o.p))) continue;
    livre += PASSO ** 2 / 1e4;
    let m = 1e4;
    for (const { linhas, b } of obstaculos) {
      // a caixa em volta já está mais longe do que o que se achou
      if (Math.max(b[0] - q[0], q[0] - b[2], b[1] - q[1], q[1] - b[3]) >= m) continue;
      for (const [a, z] of linhas) m = Math.min(m, distancia(q, a, z));
    }
    D[k] = m;
  }

  const destinos = [
    ...passagens.map((p) => ({ nome: p.nome, linhas: [p.linha] })),
    ...[...moveis, ...G.P.fixos.filter((i) => i.t === 'fxbox' && comodoDaPeca(G, i)?.id === c.id)].flatMap((i) =>
      usos(i).map((linhas) => ({ nome: i.n, linhas })),
    ),
  ];
  if (!passagens.length || destinos.length < 2) return { passagem: null, livre };
  /** O maior círculo com centro no quadradinho k encosta em uma destas linhas? */
  const encosta = (k: number, L: Linha[]) =>
    D[k]! > 0 && L.some(([a, b]) => distancia(centro(k), a, b) <= D[k]! + PASSO);

  // do quadradinho mais folgado para o mais apertado, a partir da primeira passagem
  const folga = new Float32Array(D.length);
  /** quadradinho mais apertado do caminho até cada um */
  const aperto = new Int32Array(D.length);
  const fila = new Fila();
  const entrar = (k: number, v: number, onde: number) => {
    if (v <= folga[k]!) return;
    folga[k] = v;
    aperto[k] = onde;
    fila.por(k, v);
  };
  for (let k = 0; k < D.length; k++) if (encosta(k, destinos[0]!.linhas)) entrar(k, D[k]!, k);
  const feito = new Uint8Array(D.length);
  for (let k = fila.tirar(); k != null; k = fila.tirar()) {
    if (feito[k]) continue;
    feito[k] = 1;
    const [i, j] = [k % nx, Math.floor(k / nx)];
    for (const [a, b] of [
      [i - 1, j],
      [i + 1, j],
      [i, j - 1],
      [i, j + 1],
    ] as const) {
      if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
      const v = b * nx + a;
      if (D[v]! < folga[k]!) entrar(v, D[v]!, v);
      else entrar(v, folga[k]!, aperto[k]!);
    }
  }

  let pior: { v: number; k: number; nome: string } | null = null;
  for (const d of destinos.slice(1)) {
    let melhor = -1;
    for (let k = 0; k < D.length; k++)
      if (folga[k]! > (melhor < 0 ? 0 : folga[melhor]!) && encosta(k, d.linhas)) melhor = k;
    const v = melhor < 0 ? 0 : folga[melhor]!;
    if (!pior || v < pior.v) pior = { v, k: melhor < 0 ? -1 : aperto[melhor]!, nome: d.nome };
  }
  const { v, k, nome } = pior!;
  if (k < 0) return { passagem: { cm: 0, entre: ['', ''], linha: destinos[0]!.linhas[0]!, fechado: nome }, livre };

  // a medida certa vai de um obstáculo ao outro, e não de quadradinho em quadradinho
  const q = centro(k);
  const pontos = obstaculos.flatMap((o) =>
    o.linhas.map(([a, b]) => {
      const p = maisPerto(q, a, b);
      return { nome: o.nome, p, d: Math.hypot(p[0] - q[0], p[1] - q[1]) };
    }),
  );
  pontos.sort((a, b) => a.d - b.d);
  const um = pontos[0]!;
  const oposto = (p: Ponto) =>
    ((p[0] - q[0]) * (um.p[0] - q[0]) + (p[1] - q[1]) * (um.p[1] - q[1])) /
    (um.d * Math.hypot(p[0] - q[0], p[1] - q[1]) || 1);
  const outro = pontos.find((o) => oposto(o.p) < -0.6);
  const cm = outro ? Math.hypot(outro.p[0] - um.p[0], outro.p[1] - um.p[1]) : v * 2;
  return {
    passagem: { cm, entre: [um.nome, outro?.nome ?? ''], linha: [um.p, outro?.p ?? q] },
    livre,
  };
}
