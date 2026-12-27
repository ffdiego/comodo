import { T } from '../catalogo';
import { comodoDaPeca, comodoEm, folgaDaParede, type Geometria, type Trecho } from '../geometria';
import { RAD } from '../geometria/poligonos';
import type { Comodo, Item, Ponto } from '../modelo/tipos';
import { COBERTURA, LAJE, PAREDES, VIDROS, CORES_FORA, construcaoDe } from './materiais';

/** Superfície que dá para a rua, com o ponto onde se confere a sombra. */
export interface Exposta {
  /** m² */
  area: number;
  n: Ponto;
  pontos: [Ponto, number][];
  /** embaixo de um teto, como a porta da varanda: vê menos céu */
  coberta: boolean;
}
export interface Fachada extends Exposta {
  /** W/K entre o meio da parede e a rua */
  g: number;
}
export interface Vidraca extends Exposta {
  id: string;
  /** parte do sol que a cortina deixa passar; 1 sem cortina */
  cortina: number;
  /** m² que abrem para ventilar */
  abre: number;
}
/** Um cômodo para as contas de calor: o ar, a massa das paredes e a do piso e do teto. */
export interface Zona {
  id: string;
  nome: string;
  tipo: string;
  /** m² e m³ */
  piso: number;
  volume: number;
  /** massa das paredes: J/K, e W/K entre ela e o ar */
  c: number;
  gma: number;
  /** o mesmo para piso e teto */
  cLaje: number;
  gLaje: number;
  fachadas: Fachada[];
  vidros: Vidraca[];
  /** vizinhos dentro de casa: W/K pelas paredes, m² de porta e m² de vão livre */
  para: Map<number, { parede: number; porta: number; vao: number }>;
  /** calor de gente e aparelhos por hora do dia, em W */
  ganhos: number[];
  /** BTU/h dos aparelhos colocados */
  btu: number;
  /** se dá para pôr ar-condicionado */
  ar: boolean;
  /** se é usado para trabalhar, e não para dormir */
  trabalho: boolean;
}
const RSI = 0.13;
const RSE = 0.04;
const PASSO = 20; // cm entre as amostras ao longo da parede

/** Cômodos em que se costuma pôr ar-condicionado. */
export const costumaTerAr = (tipo: string): boolean => ['sala', 'quarto', 'escritorio'].includes(tipo);
/** O que a planta diz ou, se ela não diz, o costume. */
export const aceitaAr = (c: Pick<Comodo, 'tipo' | 'ar'>): boolean => c.ar ?? costumaTerAr(c.tipo);

const tem = (itens: Item[], ...t: string[]) => itens.some((i) => t.includes(i.t));
/** Cômodo de trabalho: tem mesa ou computador, ou a planta diz que é escritório. */
const temMesa = (tipo: string, itens: Item[]) =>
  itens.some((i) => T[i.t]?.cl === 'Computador') || tem(itens, 'desk') || tipo === 'escritorio';
const temCama = (itens: Item[]) => tem(itens, 'bed', 'queen', 'single', 'cbai', 'palet');

function calorInterno(tipo: string, itens: Item[]): number[] {
  const h = Array<number>(24).fill(0);
  const soma = (de: number, ate: number, w: number) => {
    for (let k = de; k !== ate; k = (k + 1) % 24) h[k]! += w;
  };
  const mesa = temMesa(tipo, itens);
  if (temCama(itens) || (tipo === 'quarto' && !mesa)) soma(22, 7, 70);
  if (mesa) soma(8, 18, 70 + 150); // uma pessoa e o computador
  if (tipo === 'sala') soma(18, 23, 80 + 100); // uma pessoa e a TV
  if (tipo === 'cozinha') {
    soma(0, 23, 50); // geladeira
    soma(23, 0, 50);
    soma(12, 13, 500);
    soma(19, 20, 500);
  }
  return h;
}

/** Cortina ou persiana na frente de um vidro: quanto sol passa, contando a parte do vidro que ela cobre. */
function cortinaDe(t: Trecho, itens: Item[]): number {
  let passa = 1;
  for (const i of itens) {
    const sol = T[i.t]?.sol;
    if (sol == null) continue;
    const [dx, dy] = [i.x - t.a[0], i.y - t.a[1]];
    if (Math.abs(dx * t.n[0] + dy * t.n[1]) > t.e / 2 + 35) continue;
    if (Math.abs(Math.cos(i.r * RAD) * t.u[0] + Math.sin(i.r * RAD) * t.u[1]) < 0.9) continue;
    const m = dx * t.u[0] + dy * t.u[1];
    const cobre = Math.max(0, Math.min(t.L, m + i.w / 2) - Math.max(0, m - i.w / 2)) / t.L;
    passa *= 1 - cobre * (1 - sol);
  }
  return passa;
}

/** Transforma a planta e os móveis em zonas de calor. A varanda conta como rua. */
export function zonas(G: Geometria, itens: Item[]): Zona[] {
  const k = construcaoDe(G.P);
  const H = G.H / 100;
  const doComodo = (id: string) => itens.filter((i) => comodoDaPeca(G, i)?.id === id);
  const Z: Zona[] = G.casa
    .filter((c) => c.tipo !== 'varanda' && c.area > 0)
    .map((c) => {
      const L = doComodo(c.id);
      const laje = c.area / (LAJE.r / 4 + RSI);
      return {
        id: c.id,
        nome: c.nome,
        tipo: c.tipo,
        piso: c.area,
        volume: c.area * H,
        c: 0,
        gma: 0,
        cLaje: c.area * ((k.acima === 'cobertura' ? COBERTURA.ct : LAJE.ct / 2) + LAJE.ct / 2) * 1000,
        gLaje: 2 * laje,
        fachadas: [],
        vidros: [],
        para: new Map(),
        ganhos: calorInterno(c.tipo, L),
        btu: L.reduce((s, i) => s + (i.t === 'ar' ? (i.btu ?? T.ar!.o!.btu!) : 0), 0),
        ar: aceitaAr(c),
        trabalho: temMesa(c.tipo, L) && !temCama(L),
      };
    });
  const indice = new Map(Z.map((z, i) => [z.id, i]));
  const liga = (a: number, b: number) => {
    const por = (de: number, ate: number) => {
      const p = Z[de]!.para;
      if (!p.has(ate)) p.set(ate, { parede: 0, porta: 0, vao: 0 });
      return p.get(ate)!;
    };
    return [por(a, b), por(b, a)];
  };

  for (const t of [...G.pecas, ...G.vaos]) {
    const ab = 'ab' in t ? (t as Geometria['vaos'][number]).ab : null;
    if (ab?.tipo === 'guarda') continue;
    const N = Math.max(1, Math.round(t.L / PASSO));
    const folga = folgaDaParede(t.e);
    /** o que há de cada lado, em cada pedaço */
    const lado = (s: number, m: 1 | -1): string => {
      const o = t.e / 2 + 3;
      return comodoEm(G, [t.a[0] + t.u[0] * s + t.n[0] * o * m, t.a[1] + t.u[1] * s + t.n[1] * o * m], folga);
    };
    const grupos = new Map<string, { f: string; tr: string; s: number[] }>();
    for (let q = 0; q < N; q++) {
      const s = ((q + 0.5) * t.L) / N;
      const [f, tr] = [lado(s, 1), lado(s, -1)];
      const chave = f + '|' + tr;
      if (!grupos.has(chave)) grupos.set(chave, { f, tr, s: [] });
      grupos.get(chave)!.s.push(s);
    }
    for (const { f, tr, s } of grupos.values()) {
      const [i, j] = [indice.get(f), indice.get(tr)];
      if (i == null && j == null) continue;
      if (i === j) continue;
      const larg = (s.length * t.L) / N / 100;
      const ha = !ab ? 0 : Math.min(G.H, ab.h ?? 212) / 100;
      const dentro = i != null && j != null;
      const mat = PAREDES[t.parede.mat ?? (dentro ? k.internas : k.externas)];
      const rp = Math.max(0.01, 1 / mat.u - RSI - RSE);
      const cheia = larg * (H - ha);
      /** a massa de um cômodo ganha um pedaço de parede */
      const soma = (z: Zona, parte: number) => {
        z.c += cheia * mat.ct * 1000 * parte;
        // meia parede: a massa dela fica a um quarto da espessura; parede de fora, no meio
        z.gma += cheia / ((rp * parte) / 2 + RSI);
      };
      if (dentro) {
        soma(Z[i]!, 0.5);
        soma(Z[j]!, 0.5);
        for (const p of liga(i, j)) {
          p.parede += cheia / (rp / 2);
          if (ab?.tipo === 'porta') p.porta += ab.fechada ? 0 : larg * ha;
          else if (ab) p.vao += larg * ha;
        }
        continue;
      }
      const z = Z[(i ?? j)!]!;
      const m = i != null ? -1 : 1; // para que lado é a rua
      const fora = m > 0 ? f : tr;
      if (t.parede.divisa === 'vizinho' && !fora && !(ab && ab.tipo !== 'porta')) {
        soma(z, 0.5); // do outro lado a temperatura é parecida
        continue;
      }
      const n: Ponto = [t.n[0] * m, t.n[1] * m];
      const o = t.e / 2 + 1;
      const em = (v: number): Ponto => [t.a[0] + t.u[0] * v + n[0] * o, t.a[1] + t.u[1] * v + n[1] * o];
      const coberta = !!fora;
      if (cheia > 0) {
        soma(z, 1);
        const pontos = [s[Math.floor(s.length / 4)]!, s[Math.floor((3 * s.length) / 4)]!];
        z.fachadas.push({
          area: cheia,
          n,
          coberta,
          pontos: pontos.map((v) => [em(v), G.H / 2]),
          g: cheia / (rp / 2 + RSE),
        });
      }
      if (ab && ab.tipo !== 'porta') {
        const pe = ab.tipo === 'janela' ? (ab.peitoril ?? 110) : 0;
        const altos = [0.25, 0.75].map((q) => pe + q * ha * 100);
        z.vidros.push({
          id: ab.id,
          area: larg * ha,
          n,
          coberta,
          pontos: [0.17, 0.5, 0.83].flatMap((q) => altos.map((h): [Ponto, number] => [em(q * t.L), h])),
          cortina: cortinaDe(t, itens),
          abre: (larg * ha) / 2, // janela e porta de correr abrem pela metade
        });
      }
    }
  }
  // cômodos que se encostam sem parede no meio, como sala e cozinha abertas
  const areas = G.casa.flatMap((c) => c.areas.map((a) => ({ a, i: indice.get(c.id) })));
  const livre = (x: number, y: number) =>
    ![...G.pecas, ...G.vaos].some((t) => {
      const [dx, dy] = [x - t.a[0], y - t.a[1]];
      const s = dx * t.u[0] + dy * t.u[1];
      return s > -1 && s < t.L + 1 && Math.abs(dx * t.n[0] + dy * t.n[1]) < t.e / 2 + 1;
    });
  areas.forEach(({ a, i }, q) => {
    for (const { a: b, i: j } of areas.slice(q + 1)) {
      if (i == null || j == null || i === j) continue;
      for (const [x, y, w, d, X, Y, W, D, emPe] of [
        [a.x, a.y, a.l, a.p, b.x, b.y, b.l, b.p, true],
        [a.y, a.x, a.p, a.l, b.y, b.x, b.p, b.l, false],
      ] as const) {
        const [de, ate] = [Math.max(y, Y), Math.min(y + d, Y + D)];
        if (ate - de < 5) continue;
        const borda = Math.abs(x + w - X) <= 12 ? (x + w + X) / 2 : Math.abs(X + W - x) <= 12 ? (X + W + x) / 2 : null;
        if (borda == null) continue;
        let m2 = 0;
        for (let v = de + 2.5; v < ate; v += 5) if (emPe ? livre(borda, v) : livre(v, borda)) m2 += 0.05 * H;
        if (m2 > 0.2) for (const p of liga(i, j)) p.vao += m2;
      }
    }
  });
  return Z;
}

/** Quanto do sol entra pelo vidro e fica dentro, sem contar cortina. */
export const fatorDoVidro = (G: Geometria) => {
  const v = VIDROS[construcaoDe(G.P).vidro];
  return { g: v.g * 0.85, u: v.u }; // 15% da janela é caixilho
};
export const absorve = (G: Geometria) => CORES_FORA[construcaoDe(G.P).cor].a;
