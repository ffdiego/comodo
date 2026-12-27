import { BRANCA, M, brilhoDe, PISOS, T, cor, corDaTinta, lmBase, recorteDaObra, spots, tintaDaFace } from '../catalogo';
import type { Pincel } from '../catalogo/modelos';
import {
  BARRA,
  FOLGA_BLOCO,
  RAD,
  barrasDaGrade,
  base,
  comodoEm,
  dividirLado,
  folgaDaParede,
  trocadas,
  type Face,
  type Geometria,
  type Trecho,
} from '../geometria';
import type { Item, Modulo, Piso, Ponto, Ponto3 } from '../modelo/tipos';

/** O que a cena mostra. Sem G, desenha só as peças (miniaturas do catálogo). */
export interface EstadoCena {
  G?: Geometria;
  itens: Item[];
  /** luminárias que clareiam mas não aparecem */
  soLuz?: Item[];
  noite: boolean;
  /** piso de cada cômodo */
  piso: Record<string, Piso>;
  /** sol na posição de um dia e hora. A sombra é a da casa toda, mesmo com um cômodo só à mostra */
  sol?: { dir: Ponto3; forca: number; cor: Ponto3; casa: Geometria; itens: Item[] } | null;
  sel?: string | null;
  acab?: Record<string, string>;
  modo?: Modulo;
  /** cortadas: as paredes entre a câmera e os cômodos ficam baixas; dentro: inteiras e com teto */
  paredes?: 'cortadas' | 'inteiras' | 'dentro';
}
export interface Limites {
  /** quantas luzes e quantas caixas de sombra a placa de vídeo aguenta */
  NL: number;
  NB: number;
}
/** diz se um lado (normal da parede) está de costas para a câmera */
export type Longe = (x: number, y: number) => boolean;
export interface Luz {
  p: Ponto3;
  /** intensidade, alcance, direção, abertura do facho, cor (0 quente a 1 fria) e fila no mapa de paredes */
  I: number;
  al: number;
  d: Ponto3;
  ab: number;
  q: number;
  f: number;
}
/** Face desenhada, com a altura em que ela aparece. */
export interface FacePintavel extends Face {
  z0: number;
  z1: number;
}
export interface Malha {
  faces: FacePintavel[];
  n: number;
  V: Float32Array;
  Vd: Float32Array;
  brilho: Float32Array;
  luzes: Luz[];
  OB: number[];
  OH: number[];
  sel: number;
}

const LOW = 42,
  CUT = '#1b2147',
  ESQ = '#15171d',
  GRADE = '#f3f4f6';
export const rgb = (h: string) => [1, 3, 5].map((k) => Math.pow(parseInt(h.slice(k, k + 2), 16) / 255, 2.2));

/**
 * Quadro, espelho ou letreiro visto por trás. A parede dele está baixa, então ele taparia o cômodo vizinho.
 * A peça selecionada continua aparecendo.
 */
export function deCostas(E: EstadoCena, i: Item, longe: Longe): boolean {
  const t = T[i.t];
  if (!E.G || E.paredes === 'inteiras' || E.paredes === 'dentro' || i.id === E.sel) return false;
  if (!t || !['moveis', 'luz'].includes(t.mod) || !t.f.includes('w') || i.d > 12) return false;
  return (i.z ?? t.z) + (i.h || t.h) > LOW && longe(-Math.sin(i.r * RAD), Math.cos(i.r * RAD));
}

/** Monta os triângulos, as luzes e as caixas de sombra de uma cena. */
export function construir(E: EstadoCena, limites: Limites, longe: Longe): Malha {
  const { G, itens, soLuz = [], sel, acab = {}, modo, paredes } = E,
    { NL, NB } = limites;
  const V: number[] = [],
    Vd: number[] = [],
    brilho: number[] = [],
    luzes: Luz[] = [],
    OB: number[] = [],
    OH: number[] = [],
    faces: FacePintavel[] = [];
  let ox = 0,
    oy = 0,
    oz = 0,
    co = 1,
    si = 0,
    id = 0,
    selId = 0;
  const lugar = (x: number, y: number, z: number, r: number, k: number) => {
      ox = x;
      oy = y;
      oz = z;
      co = Math.cos(r * RAD);
      si = Math.sin(r * RAD);
      id = k;
    },
    zero = () => lugar(0, 0, 0, 0, 0);
  /** luminária apagada: o que brilharia nela fica cinza */
  let apagada = false;
  const CINZA = rgb('#4a4642');
  const pt = (x: number, y: number, z: number): Ponto3 => [ox + x * co - y * si, oy + x * si + y * co, oz + z],
    nr = (x: number, y: number, z: number): Ponto3 => [x * co - y * si, x * si + y * co, z];
  const face = (a: Ponto3, b: Ponto3, c: Ponto3, d: Ponto3, n: Ponto3, k: number[], m: number) => {
    if (apagada && (m === 4 || m === 5)) [k, m] = [CINZA, 0];
    for (const q of [a, b, c, a, c, d]) V.push(...pt(...q), ...nr(...n), ...k, m, id);
  };
  const cx: Pincel['cx'] = (x0, x1, y0, y1, z0, z1, hex, m = 0, topo) => {
    if (x1 <= x0 || y1 <= y0 || z1 <= z0) return;
    const k = rgb(hex),
      t = topo ? rgb(topo) : k;
    face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], t, topo ? 0 : m);
    if (z0 + oz > 1) face([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], k, m);
    face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], k, m);
    face([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], k, m);
    face([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], k, m);
    face([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], k, m);
  };
  const ci: Pincel['ci'] = (x, y, z0, z1, r0, r1, hex, m = 0, ry = 1, N = 18) => {
    const k = rgb(hex);
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 2 * Math.PI,
        b = ((j + 1) / N) * 2 * Math.PI,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        mm = (a + b) / 2;
      face(
        [x + ca * r0, y + sa * r0 * ry, z0],
        [x + cb * r0, y + sb * r0 * ry, z0],
        [x + cb * r1, y + sb * r1 * ry, z1],
        [x + ca * r1, y + sa * r1 * ry, z1],
        [Math.cos(mm), Math.sin(mm), 0],
        k,
        m,
      );
      face(
        [x, y, z1],
        [x + ca * r1, y + sa * r1 * ry, z1],
        [x + cb * r1, y + sb * r1 * ry, z1],
        [x, y, z1],
        [0, 0, 1],
        k,
        m,
      );
    }
  };
  const vd: Pincel['vd'] = (x0, x1, y0, y1, z0, z1) => {
    const f: Ponto3[] = [
      [x0, y0, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x0, y0, z1],
    ];
    for (const j of [0, 1, 2, 0, 2, 3]) Vd.push(...pt(...f[j]), 1);
  };
  const qd: Pincel['qd'] = (a, b, c, d, n, k, f = 1) =>
    face(
      a,
      b,
      c,
      d,
      n,
      rgb(k).map((o) => o * f),
      0,
    );
  // no material 6 a cor leva a posição da imagem no atlas
  const im: Pincel['im'] = (x0, x1, y, z0, z1, obra) => {
    if (x1 <= x0 || z1 <= z0) return;
    const [u0, v0, u1, v1] = recorteDaObra(obra, (x1 - x0) / (z1 - z0));
    const cantos: [Ponto3, number, number][] = [
      [[x0, y, z0], u0, v1],
      [[x1, y, z0], u1, v1],
      [[x1, y, z1], u1, v0],
      [[x0, y, z1], u0, v0],
    ];
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const [q, u, v] = cantos[j]!;
      V.push(...pt(...q), ...nr(0, 1, 0), u, v, 0, 6, id);
    }
  };
  const b: Pincel = { cx, ci, vd, qd, im };

  if (G) {
    const H = G.H;
    zero();
    // pisos: no material 1 a cor leva qual é o piso
    const pisoDe = (c: string) => [PISOS.indexOf(E.piso[c] ?? 'p'), 0, 0];
    for (const r of G.comodos) {
      const m = ['banheiro', 'cozinha', 'varanda', 'servico'].includes(r.tipo) ? 2 : 1;
      for (const a of r.areas) {
        face(
          [a.x, a.y, 0],
          [a.x + a.l, a.y, 0],
          [a.x + a.l, a.y + a.p, 0],
          [a.x, a.y + a.p, 0],
          [0, 0, 1],
          m === 1 ? pisoDe(r.id) : rgb('#e6e9f0'),
          m,
        );
        cx(a.x - 10, a.x + a.l + 10, a.y - 10, a.y + a.p + 10, -14, -0.6, '#8d92a8');
      }
    }
    for (const v of G.vaos)
      if (!['janela', 'guarda'].includes(v.ab.tipo)) {
        const [q0, q1, q2, q3] = v.poly.map((q): Ponto3 => [q[0], q[1], 0.05]) as [Ponto3, Ponto3, Ponto3, Ponto3];
        face(
          q0,
          q1,
          q2,
          q3,
          [0, 0, 1],
          ...((v.ab.tipo === 'vao' ? [pisoDe(comodoEm(G, v.c, 20)), 1] : [rgb('#cfc8bd'), 0]) as [number[], number]),
        );
      }
    const inteiras = paredes === 'inteiras' || paredes === 'dentro';
    const cheia = (p: Trecho) => inteiras || (p.fora && longe(...p.fora));
    // a cor e o material de uma tinta; o cimento queimado tem textura própria
    const tinta = (dono: string, comodo: string): [number[], number] => {
      const v = tintaDaFace(acab, dono, comodo);
      return [rgb(corDaTinta(v)), v === 'k' ? 3 : 0];
    };
    /** Um lado de parede ou shaft, dividido onde muda o cômodo da frente. Coordenadas da casa. */
    const lado = (dono: string, p: Ponto, u: Ponto, L: number, n: Ponto, folga: number, z0: number, z1: number) => {
      const at = (s: number): Ponto => [p[0] + u[0] * s, p[1] + u[1] * s];
      for (const [s, t, comodo] of dividirLado(G, p, u, L, n, folga)) {
        const [a, b] = [at(s), at(t)];
        face([...a, z0], [...b, z0], [...b, z1], [...a, z1], [...n, 0], ...tinta(dono, comodo));
        faces.push({ dono, comodo, a, b, n, z0, z1 });
      }
    };
    const trecho = (p: Trecho, z0: number, z1: number, topo: string | null = CUT) => {
      if (z1 <= z0) return;
      zero();
      const { a, b, u, n } = p;
      const h = p.e / 2;
      const id = p.parede.id;
      const menos: Ponto = [-n[0], -n[1]];
      lado(id, [a[0] + n[0] * h, a[1] + n[1] * h], u, p.L, n, folgaDaParede(p.e), z0, z1);
      lado(id, [a[0] - n[0] * h, a[1] - n[1] * h], u, p.L, menos, folgaDaParede(p.e), z0, z1);
      // as pontas têm a cor do cômodo em que aparecem
      const c = p.poly.map((q) => [q[0], q[1]]) as [Ponto, Ponto, Ponto, Ponto];
      for (const [q, r, m, s] of [
        [c[0], c[3], a, -1],
        [c[1], c[2], b, 1],
      ] as const) {
        const onde = comodoEm(G, [m[0] + u[0] * s * 3, m[1] + u[1] * s * 3]);
        face([...q, z0], [...r, z0], [...r, z1], [...q, z1], [u[0] * s, u[1] * s, 0], ...tinta(id, onde));
      }
      const [k, mat] = topo ? [rgb(topo), 0] : tinta(id, '');
      const plano = (z: number) => c.map((q): Ponto3 => [...q, z]) as [Ponto3, Ponto3, Ponto3, Ponto3];
      face(...plano(z1), [0, 0, 1], k, mat);
      if (z0 > 1) face(...plano(z0), [0, 0, -1], rgb(BRANCA), 0);
    };
    if (paredes === 'dentro')
      for (const r of G.comodos)
        for (const a of r.areas)
          face(
            [a.x, a.y, H],
            [a.x + a.l, a.y, H],
            [a.x + a.l, a.y + a.p, H],
            [a.x, a.y + a.p, H],
            [0, 0, -1],
            rgb('#f4f2ee'),
            0,
          );
    for (const p of G.pecas) trecho(p, 0, cheia(p) ? H : LOW);
    zero();
    for (const o of G.blocos) {
      const livre = (x: number, y: number) =>
          longe(x, y) &&
          ![-20, 0, 20].some((t) =>
            [14, 40, 90].some((s) =>
              G.em(o.x + o.l / 2 + x * (o.l / 2 + s) + y * t, o.y + o.p / 2 + y * (o.p / 2 + s) + x * t),
            ),
          ),
        q = inteiras || livre(1, 0) || livre(-1, 0) || livre(0, -1) || livre(0, 1);
      const z1 = q ? H : LOW;
      for (const [p, u, L, n] of [
        [[o.x, o.y], [1, 0], o.l, [0, -1]],
        [[o.x, o.y + o.p], [1, 0], o.l, [0, 1]],
        [[o.x, o.y], [0, 1], o.p, [-1, 0]],
        [[o.x + o.l, o.y], [0, 1], o.p, [1, 0]],
      ] as [Ponto, Ponto, number, Ponto][])
        lado(o.id, p, u, L, n, FOLGA_BLOCO, 0, z1);
      face(
        [o.x, o.y, z1],
        [o.x + o.l, o.y, z1],
        [o.x + o.l, o.y + o.p, z1],
        [o.x, o.y + o.p, z1],
        [0, 0, 1],
        rgb(CUT),
        0,
      );
    }
    for (const v of G.vaos) {
      const o = v.ab,
        f = cheia(v),
        h = o.h || 212,
        w = v.L / 2;
      if (o.tipo === 'janela') {
        const s = o.peitoril ?? 110,
          t = Math.min(H, s + h);
        if (!f) {
          trecho(v, 0, LOW);
          continue;
        }
        trecho(v, 0, s, null);
        if (t < H) trecho(v, t, H);
        lugar(v.c[0], v.c[1], 0, v.r, 0);
        cx(-w, w, -1.5, 1.5, s, s + 4, ESQ);
        cx(-w, w, -1.5, 1.5, t - 4, t, ESQ);
        cx(-2, 2, -1.5, 1.5, s, t, ESQ);
        for (const q of [-1, 1]) cx(q * (w - 1.5) - 1.5, q * (w - 1.5) + 1.5, -1.5, 1.5, s, t, ESQ);
        vd(-w, w, 0, 0, s, t);
      } else if (o.tipo === 'guarda') {
        lugar(v.c[0], v.c[1], 0, v.r, 0);
        // grade branca: barras em pé entre dois perfis, solta do piso sobre três pés
        const m = BARRA / 2;
        cx(-w, w, -2.5, 2.5, h - 5, h, GRADE);
        cx(-w, w, -2, 2, 10, 14, GRADE);
        for (const x of barrasDaGrade(v.L)) cx(x - m, x + m, -m, m, 14, h - 5, GRADE);
        for (const x of [-w + 2.5, 0, w - 2.5]) cx(x - 2.5, x + 2.5, -2, 2, 0, 10, GRADE);
      } else {
        if (f && h < H) trecho(v, h, H);
        const a = f ? h : LOW;
        lugar(v.c[0], v.c[1], 0, v.r, 0);
        if (o.tipo === 'vidro') {
          cx(-w, w, -2, 2, 0, 4, ESQ);
          for (const q of [-1, 0, 1]) cx(q * (w - 2) - 2, q * (w - 2) + 2, -2, 2, 0, a, ESQ);
          vd(-w, w, 0, 0, 4, a);
        } else if (v.porta) {
          if (o.fechada) {
            cx(-w, w, -3, 3, 0, a, '#6b4632', 0, f ? null : CUT);
            if (f) {
              const x = o.dobradica === 'fim' ? -w + 7 : w - 9;
              cx(x, x + 3, -7, 7, 98, 104, '#d9c9a0');
            }
          } else {
            const { eixo: q, aberta: m } = v.porta!;
            lugar((q[0] + m[0]) / 2, (q[1] + m[1]) / 2, 0, Math.atan2(m[1] - q[1], m[0] - q[0]) / RAD, 0);
            cx(-w, w, -1.8, 1.8, 0, a, '#b98a5e', 0, f ? null : CUT);
          }
        }
      }
    }
    const novas = trocadas(itens, G.P.fixos);
    for (const f of G.P.fixos) {
      const t = T[f.t];
      if (!t || (novas.has(f.id) && modo !== 'planta')) continue;
      let k = 0;
      const h = f.h || t.h;
      if (!t.f.includes('x') && OB.length / 4 < NB - 8) {
        OB.push(f.x, f.y, Math.cos(f.r * RAD), Math.sin(f.r * RAD));
        OH.push(f.w / 2 - 1, f.d / 2 - 1, 0, h - 3);
        k = OB.length / 4;
      }
      if (f.id === sel) selId = k = k || 101;
      lugar(f.x, f.y, f.z ?? t.z, f.r, k);
      M[f.t]?.(b, f.w / 2, f.d / 2, h, cor(f.c ?? t.c), f);
    }
  }
  const comLuz = new Set<string>(),
    nItens = [...itens].sort((p, q) => (T[q.t]?.f.includes('p') ? 1 : 0) - (T[p.t]?.f.includes('p') ? 1 : 0));
  const ocultas = new Set(soLuz);
  for (const i of [...nItens, ...soLuz]) {
    const t = T[i.t];
    if (!t || !M[i.t]) continue;
    const oculta = ocultas.has(i),
      brilhos = brilho.length;
    if (oculta && t.mod !== 'luz') continue;
    const w = i.w / 2,
      d = i.d / 2,
      h = i.h || t.h,
      z = base(i, itens, G?.P.fixos ?? []);
    let k = 0;
    // caixas de sombra: sobra pouca vaga, então peças finas ou vazadas ficam de fora
    const solido =
      t.mod === 'moveis' &&
      !/[pxr]/.test(t.f) &&
      ![
        'plant',
        'vaso',
        'metal',
        'shelf',
        'tabua',
        'esp',
        'quadro',
        'toa',
        'prat',
        'hort',
        'stool',
        'tvp',
        'espc',
        'vdiv',
        'boxv',
        'ripa',
        'telap',
        'guit',
        'guitp',
        'arara',
        'escd',
        'bici',
        'rede',
        'barm',
        'carr',
        'pegb',
      ].includes(i.t) &&
      i.w * i.d > 300;
    if (solido && OB.length / 4 < NB) {
      OB.push(i.x, i.y, Math.cos(i.r * RAD), Math.sin(i.r * RAD));
      const m = ['table', 'table4', 'desk', 'deskv', 'round', 'coffee', 'side'].includes(i.t),
        a = i.t === 'chair' ? 46 : i.t.startsWith('office') ? 50 : ['bed', 'queen', 'single'].includes(i.t) ? 52 : h;
      OH.push(w, d, z + (m ? h - 4 : 0), z + a);
      k = OB.length / 4;
    }
    if (!k) k = 100 + (i.id === sel ? 1 : 0);
    if (i.id === sel) selId = k;
    lugar(i.x, i.y, z, i.r, k);
    apagada = t.mod === 'luz' && !!i.off;
    if (!oculta && !deCostas(E, i, longe)) M[i.t]!(b, w, d, h, cor(i.c ?? t.c), i);
    apagada = false;
    if (t.mod === 'eletrica' && modo === 'eletrica') {
      // destaque do módulo elétrico
      const s = i.st === 'existe' ? '#37c978' : i.st === 'ok' ? '#ffd24a' : '#ff9d4d';
      cx(-w - 3, w + 3, -d, -d + 1, -3, h + 3, s, 5);
      if ((!paredes || paredes === 'cortadas') && z > LOW) cx(-0.5, 0.5, -d, -d + 1, LOW - z, 0, s, 5);
    }
    if (t.mod !== 'luz' || !G) continue;
    const r = G.comodo(i.x, i.y);
    if (r) comLuz.add(r.id);
    if (i.off) continue;
    const pw = (i.lm || lmBase(i.t)) / lmBase(i.t),
      kv = i.k || 2700,
      q = kv < 4000 ? Math.max(0, (kv - 2700) / 2600) : Math.min(1, 0.5 + (kv - 4000) / 5000);
    let forca = brilhoDe(i);
    const luz = (x: number, y: number, zz: number, I: number, al: number, dir?: Ponto3 | null, ab?: number | null) => {
      const p = pt(x, y, zz);
      luzes.push({ p, I: I * pw * forca, al, d: dir ? nr(...dir) : [0, 0, -1], ab: ab ?? -1, q, f: 0 });
      brilho.push(...p, ab == null ? 70 : 34);
    };
    if (i.t === 'track') {
      const S = spots(i),
        n = Math.min(5, S.length),
        l = Math.hypot(0.5, 0.87),
        ref = Math.max(1, S.length / n);
      for (let u = 0; u < n; u++) {
        // com mais de 5 spots, cada luz da cena vale por um grupo deles
        const grupo = S.map((_, q) => q).filter((q) => Math.floor((q * n) / S.length) === u);
        forca = grupo.reduce((s, q) => s + brilhoDe(i, q), 0) / grupo.length;
        if (!forca) continue;
        const x = -w + (i.w * (u + 0.5)) / n,
          v = (4 / S.length) * ref;
        if (i.m) luz(x, 0, h - 25, 3.6 * v, 17000, [0, 0, -1], 0.74);
        else luz(x, 6, h - 21, 4.6 * v, 17000, [0, 0.5 / l, -0.87 / l], 0.78);
      }
    } else if (i.t === 'pend') {
      luz(0, 0, -4, 2.6, 9500, [0, 0, -1], 0.12);
      luz(0, 0, 2, 0.35, 16000);
    } else if (['globo', 'papel', 'palha'].includes(i.t)) {
      // o globo e o papel espalham para todo lado; a palha joga quase tudo para baixo
      if (i.t === 'palha') luz(0, 0, -2, 2.4, 9500, [0, 0, -1], 0.1);
      luz(0, 0, i.t === 'palha' ? 6 : -3, i.t === 'palha' ? 0.4 : 1.5, 13000);
    } else if (i.t === 'sput') luz(0, 0, 4, 1.7, 14000);
    else if (i.t === 'arco') luz(w - 16, 0, h * 0.5, 2.6, 9500, [0, 0, -1], 0.12);
    else if (/^(neon|marq)/.test(i.t)) {
      luz(0, d + 8, h / 2, 0.55, 5000);
      brilho.length -= 4; // o halo esconderia o desenho
    } else if (i.t === 'plaf') luz(0, 0, -4, 1.7, 14000);
    else if (i.t === 'spot') luz(0, 0, -2, 4, 17000, [0, 0, -1], 0.74);
    else if (i.t === 'refl') luz(0, 12, h - 12, 3, 10000, [0, 0.55, -0.83], 0.35);
    else if (i.t === 'stand') luz(0, 0, h - 8, 1.7, 11000);
    else if (i.t === 'lamp') luz(0, 0, h + 6, 1.05, 6500);
    else if (i.t === 'arand') {
      luz(0, d + 3, h + 3, 1.3, 5000, [0, 0, 1], 0.1);
      luz(0, d + 3, -3, 1.5, 6500, [0, 0, -1], 0.1);
    } else if (i.t === 'cord') {
      let e = -w;
      while (e < w) {
        const f = Math.min(w, e + 22);
        brilho.push(...pt((e + f) / 2, 0, h - 5), 20);
        e = f;
      }
      const n = Math.max(1, Math.min(4, Math.round(i.w / 65)));
      for (let u = 0; u < n; u++) {
        luz(-w + (i.w * (u + 0.5)) / n, 0, h - 6, 1, 9000);
        brilho.length -= 4;
      }
    } else {
      const n = Math.max(1, Math.min(4, Math.round(i.w / 65)));
      for (let u = 0; u < n; u++)
        luz(
          -w + (i.w * (u + 0.5)) / n,
          0,
          i.t === 'ledb' ? -3 : 10,
          i.t === 'ledb' ? 1 : 0.5,
          5000,
          i.t === 'ledb' ? [0, 0, -1] : null,
          i.t === 'ledb' ? 0.05 : null,
        );
    }
    if (oculta) brilho.length = brilhos;
  }
  // cômodo sem nenhuma luminária: luz provisória de teto, só para a cena não ficar preta
  if (G)
    for (const r of G.comodos)
      if (!comLuz.has(r.id) && r.tipo !== 'varanda' && r.area > 1.5 && luzes.length < NL) {
        zero();
        luzes.push({
          p: [...r.centro, G.H - 10],
          I: Math.min(2.2, 1.1 + r.area * 0.12),
          al: 14000,
          d: [0, 0, -1],
          ab: -1,
          q: 0.1,
          f: 0,
        });
        brilho.push(...r.centro, G.H - 8, 34);
        ci(...r.centro, G.H - 6, G.H - 1, 10, 10, '#ffd9a3', 4);
      }
  const sobra = luzes.length - NL;
  if (sobra > 0) luzes.sort((p, q) => q.I - p.I).length = NL;
  return {
    n: V.length / 11,
    V: new Float32Array(V),
    Vd: new Float32Array(Vd),
    brilho: new Float32Array(brilho),
    luzes,
    OB,
    OH,
    faces,
    sel: selId,
  };
}
