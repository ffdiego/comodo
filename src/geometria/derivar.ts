import type { Abertura, Area, Bloco, Caixa, Comodo, Parede, Planta, Poligono, Ponto } from '../modelo/tipos';
import { RAD, bb, ret } from './poligonos';

/** Pedaço reto de parede. */
export interface Trecho {
  parede: Parede;
  /** direção da parede e normal */
  u: Ponto;
  n: Ponto;
  a: Ponto;
  b: Ponto;
  c: Ponto;
  L: number;
  ini: number;
  fim: number;
  e: number;
  r: number;
  poly: Poligono;
  /** para que lado é a rua, quando só um dos lados tem cômodo */
  fora: Ponto | null;
}
export interface Vao extends Trecho {
  ab: Abertura;
  /** só em portas de abrir */
  porta?: { eixo: Ponto; aberta: Ponto; fechada: Ponto; arco: Ponto[]; giro: number };
}
export interface BlocoG extends Bloco {
  poly: Poligono;
}
export interface ComodoG extends Comodo {
  /** m² */
  area: number;
  /** perímetro em metros */
  per: number;
  maior: Area;
  centro: Ponto;
  caixa: Caixa;
}
/** x, y e vetor até a outra ponta */
export type Seg = [number, number, number, number];
export interface Geometria {
  P: Planta;
  /** pé-direito */
  H: number;
  /** trechos cheios de parede */
  pecas: Trecho[];
  vaos: Vao[];
  blocos: BlocoG[];
  sancas: BlocoG[];
  /** arestas que param a luz. Servem também de obstáculo para quem caminha */
  segs: Seg[];
  caixa: Caixa;
  comodos: ComodoG[];
  /** todos os cômodos, mesmo quando só alguns estão à mostra */
  casa: ComodoG[];
  /** cômodo em um ponto, com folga opcional */
  em(x: number, y: number, folga?: number): ComodoG | undefined;
  comodo(x: number, y: number): ComodoG | undefined;
  N: number;
  /** distância de uma luz até a primeira parede, em N direções */
  alcance(x: number, y: number): Float32Array;
}

/** Marca as paredes externas: as que têm cômodo só de um lado. */
export function marcarFora(trechos: Trecho[], em: Geometria['em']): void {
  for (const p of trechos) {
    let f = 0,
      t = 0;
    for (const s of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const x = p.a[0] + (p.b[0] - p.a[0]) * s,
        y = p.a[1] + (p.b[1] - p.a[1]) * s,
        o = p.e / 2 + 12;
      if (em(x + p.n[0] * o, y + p.n[1] * o)) f++;
      if (em(x - p.n[0] * o, y - p.n[1] * o)) t++;
    }
    p.fora = f && !t ? [-p.n[0], -p.n[1]] : t && !f ? p.n : null;
  }
}

/** Transforma a planta base em geometria pronta para desenhar, encaixar e iluminar. */
export function derivar(P: Planta): Geometria {
  const pecas: Trecho[] = [],
    vaos: Vao[] = [],
    blocos: BlocoG[] = [],
    sancas: BlocoG[] = [];
  for (const w of P.paredes) {
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
    if (L < 1) continue;
    const u: Ponto = [(w.x2 - w.x1) / L, (w.y2 - w.y1) / L],
      n: Ponto = [-u[1], u[0]],
      h = w.e / 2;
    const at = (s: number, o = 0): Ponto => [w.x1 + u[0] * s + n[0] * o, w.y1 + u[1] * s + n[1] * o];
    const trecho = (a: number, b: number): Trecho => ({
      fora: null,
      parede: w,
      u,
      n,
      a: at(a),
      b: at(b),
      L: b - a,
      ini: a,
      fim: b,
      e: w.e,
      r: Math.atan2(u[1], u[0]) / RAD,
      c: at((a + b) / 2),
      poly: [at(a, -h), at(b, -h), at(b, h), at(a, h)],
    });
    let s = 0;
    for (const o of P.aberturas.filter((o) => o.parede === w.id).sort((p, q) => p.pos - q.pos)) {
      const a = Math.max(s, Math.min(L, o.pos)),
        b = Math.max(a, Math.min(L, o.pos + o.l));
      if (b - a < 1) continue;
      if (a - s > 0.5) pecas.push(trecho(s, a));
      const v: Vao = { ...trecho(a, b), ab: o };
      if (o.tipo === 'porta') {
        const d = (o.lado ?? 1) < 0 ? -1 : 1,
          ini = o.dobradica !== 'fim',
          q = ini ? a : b,
          dir = ini ? 1 : -1;
        const eixo = at(q, d * h),
          arco: Ponto[] = [eixo];
        for (let k = 0; k <= 6; k++) {
          const t = k * 15 * RAD,
            x = Math.cos(t) * (b - a),
            y = Math.sin(t) * (b - a);
          arco.push([eixo[0] + u[0] * dir * x + n[0] * d * y, eixo[1] + u[1] * dir * x + n[1] * d * y]);
        }
        v.porta = { eixo, aberta: at(q, d * (h + b - a)), fechada: at(ini ? b : a, d * h), arco, giro: d * dir };
      }
      vaos.push(v);
      s = b;
    }
    if (L - s > 0.5) pecas.push(trecho(s, L));
  }
  for (const b of P.blocos) (b.tipo === 'sanca' ? sancas : blocos).push({ ...b, poly: ret(b.x, b.y, b.l, b.p) });
  // arestas que param a luz
  const segs: Seg[] = [];
  const barra = (p: Poligono) =>
    p.forEach((a, k) => {
      const b = p[(k + 1) % 4]!;
      segs.push([a[0], a[1], b[0] - a[0], b[1] - a[1]]);
    });
  pecas.forEach((p) => barra(p.poly));
  blocos.forEach((b) => barra(b.poly));
  vaos.forEach((v) => {
    if (v.ab.tipo === 'janela' || v.ab.fechada) barra(v.poly);
  });
  const pts = [...pecas, ...vaos, ...blocos].flatMap((p) => p.poly);
  P.comodos.forEach((c) => c.areas.forEach((a) => pts.push(...ret(a.x, a.y, a.l, a.p))));
  const caixa: Caixa = pts.length ? bb(pts) : [0, 0, 600, 400];
  // cômodos
  const comodos: ComodoG[] = P.comodos.map((c) => {
    let per = 0,
      area = 0;
    c.areas.forEach((a, k) => {
      area += a.l * a.p;
      per += 2 * (a.l + a.p);
      c.areas.slice(k + 1).forEach((b) => {
        const ox = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x),
          oy = Math.min(a.y + a.p, b.y + b.p) - Math.max(a.y, b.y);
        if (Math.abs(ox) < 1 && oy > 0) per -= 2 * oy;
        else if (Math.abs(oy) < 1 && ox > 0) per -= 2 * ox;
      });
    });
    const m = [...c.areas].sort((a, b) => b.l * b.p - a.l * a.p)[0] || { x: 0, y: 0, l: 0, p: 0 };
    return {
      ...c,
      area: area / 1e4,
      per: per / 100,
      maior: m,
      centro: [m.x + m.l / 2, m.y + m.p / 2],
      caixa: bb(c.areas.flatMap((a) => ret(a.x, a.y, a.l, a.p)).concat(c.areas.length ? [] : [[0, 0]])),
    };
  });
  const em = (x: number, y: number, f = 0) =>
    comodos.find((c) => c.areas.some((a) => x >= a.x - f && x <= a.x + a.l + f && y >= a.y - f && y <= a.y + a.p + f));
  const comodo = (x: number, y: number) => em(x, y) || em(x, y, 14);
  marcarFora([...pecas, ...vaos], em);
  const cache = new Map<string, Float32Array>(),
    N = 512;
  // para uma luz em (x,y): distância até a primeira parede em N direções
  const alcance = (x: number, y: number) => {
    const k = Math.round(x) + ',' + Math.round(y);
    let r = cache.get(k);
    if (r) return r;
    if (cache.size > 400) cache.clear();
    r = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N - 0.5) * 2 * Math.PI,
        dx = Math.cos(a),
        dy = Math.sin(a);
      let m = 2000;
      for (const s of segs) {
        const q = dx * s[3] - dy * s[2];
        if (Math.abs(q) < 1e-6) continue;
        const ox = s[0] - x,
          oy = s[1] - y,
          t = (ox * s[3] - oy * s[2]) / q,
          v = (ox * dy - oy * dx) / q;
        if (t > 0.5 && t < m && v >= 0 && v <= 1) m = t;
      }
      r[i] = m;
    }
    cache.set(k, r);
    return r;
  };
  return {
    P,
    H: P.peDireito || 250,
    pecas,
    vaos,
    blocos,
    sancas,
    segs,
    caixa,
    comodos,
    casa: comodos,
    em,
    comodo,
    N,
    alcance,
  };
}
