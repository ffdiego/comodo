import { T, ehInterruptor, ehTomada } from '../catalogo';
import { RAD, dentro, type ComodoG, type Geometria } from '../geometria';
import type { Circuito, Item, Ponto } from '../modelo/tipos';
import { costas, doComodo, minimo } from './regras';

interface Lugar {
  x: number;
  y: number;
  r: number;
  n: Ponto;
}
interface Achado {
  p: Lugar | null;
  d: number;
}

// pontos possíveis nas paredes de um cômodo
function lugares(G: Geometria, c: ComodoG): Lugar[] {
  const o: Lugar[] = [],
    muros = [...G.pecas, ...G.blocos];
  for (const p of G.pecas)
    for (const s of [1, -1])
      for (let t = 12; t <= p.L - 8; t += 8) {
        const n: Ponto = [p.n[0] * s, p.n[1] * s],
          x = p.a[0] + p.u[0] * t + (n[0] * p.e) / 2,
          y = p.a[1] + p.u[1] * t + (n[1] * p.e) / 2,
          q: Ponto = [x + n[0] * 5, y + n[1] * 5];
        if (G.em(...q)?.id !== c.id || muros.some((m) => dentro(...q, m.poly))) continue;
        o.push({
          x: x + n[0] * 1.5,
          y: y + n[1] * 1.5,
          r: ((Math.round(Math.atan2(-n[0], n[1]) / RAD) % 360) + 360) % 360,
          n,
        });
      }
  return o;
}
const perto = (L: Lugar[], x: number, y: number, f: (p: Lugar) => boolean = () => true) =>
  L.filter(f).reduce<Achado>(
    (m, p) => {
      const d = Math.hypot(p.x - x, p.y - y);
      return d < m.d ? { p, d } : m;
    },
    { p: null, d: 1e9 },
  );
// devolve os pontos sugeridos que faltam, sem mexer nos que já existem
export function sugerir(
  G: Geometria,
  itens: Item[],
  circuitos: Circuito[],
  novo: (t: string) => Item,
): { itens: Item[]; circuitos: Circuito[] } {
  const add: Item[] = [],
    cir = circuitos.map((c) => ({ ...c })),
    todos = () => [...itens, ...add];
  const circ = (id: string, n: string, v: number) => {
    if (!cir.some((c) => c.id === id)) cir.push({ id, n, v });
    return id;
  };
  circ('c1', 'Iluminação', 127);
  const geral = (c: ComodoG) =>
    ['cozinha', 'servico'].includes(c.tipo)
      ? circ('c3', 'Tomadas da cozinha e serviço', 127)
      : c.tipo === 'banheiro'
        ? circ('c4', 'Tomadas dos banheiros', 127)
        : circ('c2', 'Tomadas da sala e quartos', 127);
  const por = (t: string, p: Lugar, z: number, o: Partial<Item>) =>
    add.push({
      ...novo(t),
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      r: p.r,
      z,
      st: 'sugestao',
      ...o,
    });
  for (const c of G.comodos) {
    const L = lugares(G, c);
    if (!L.length) continue;
    const tom = () => doComodo(G, todos(), c).filter(ehTomada),
      livre = (p: Lugar, d: number) => !tom().some((i) => Math.hypot(i.x - p.x, i.y - p.y) < d);
    // aparelhos
    for (const m of doComodo(G, itens, c)) {
      const q = T[m.t]?.tom;
      if (!q) continue;
      const nome = 'Tomada: ' + m.n,
        [x, y] = costas(m);
      if (q.ex ? todos().some((i) => i.n === nome) : tom().some((i) => Math.hypot(i.x - x, i.y - y) < 60)) continue;
      const { p } = perto(L, x, y, (p) => livre(p, 14));
      if (p)
        por(m.t === 'ar' ? 'par' : q.a > 10 ? 'to20' : q.va >= 300 ? 'to10d' : 'to10', p, q.z, {
          n: nome,
          va: q.va,
          ci: q.ex ? circ('x' + m.id, m.n, m.t === 'ar' ? 220 : 127) : geral(c),
        });
    }
    for (const f of G.P.fixos.filter((f) => G.comodo(f.x, f.y)?.id === c.id)) {
      if (f.t === 'fxpia') {
        const lado = [-0.3, 0.3].map((k): Ponto => {
          const [x, y] = costas(f),
            a = f.r * RAD;
          return [x + Math.cos(a) * f.w * k, y + Math.sin(a) * f.w * k];
        });
        for (const [x, y] of lado)
          if (!tom().some((i) => (i.z ?? 0) > 90 && (i.z ?? 0) < 140 && Math.hypot(i.x - x, i.y - y) < 40)) {
            const { p } = perto(L, x, y, (p) => livre(p, 14));
            if (p) por('to20', p, 110, { n: 'Tomada da bancada', va: 600, ci: geral(c) });
          }
      }
      if (f.t === 'fxlav' && !tom().length) {
        const [x, y] = costas(f),
          a = f.r * RAD,
          box = G.P.fixos.filter((b) => b.t === 'fxbox');
        const longe = (p: Lugar) =>
          box.every(
            (b) =>
              Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.w / 2), Math.max(0, Math.abs(p.y - b.y) - b.d / 2)) >= 60,
          );
        const { p } = perto(L, x + Math.cos(a) * 24, y + Math.sin(a) * 24, longe);
        if (p) por('to20', p, 110, { n: 'Tomada do lavatório', va: 600, ci: geral(c) });
      }
      if (f.t === 'fxbox' && !doComodo(G, todos(), c).some((i) => i.t === 'pchu')) {
        const { p } = perto(L, f.x + (f.m ? 1 : -1) * (f.w / 2), f.y);
        if (p) por('pchu', p, 215, { n: 'Chuveiro: ' + c.nome, ci: circ('ch' + c.id, 'Chuveiro: ' + c.nome, 220) });
      }
    }
    // completa o mínimo, espalhando pelo perímetro
    for (let g = 0; tom().length < minimo(c)[0] && g < 12; g++) {
      const E = tom(),
        portas = G.vaos.flatMap((v) => v.porta ?? []),
        p = L.filter((p) =>
          portas.every((v) => Math.hypot(p.x - v.fechada[0], p.y - v.fechada[1]) > 45),
        ).reduce<Achado>(
          (m, p) => {
            const d = Math.min(...E.map((i) => Math.hypot(i.x - p.x, i.y - p.y)), 1e4);
            return d > m.d ? { p, d } : m;
          },
          { p: null, d: 0 },
        ).p;
      if (!p) break;
      const z = ['cozinha', 'servico', 'varanda'].includes(c.tipo) ? 110 : 30;
      por(z === 110 && c.tipo !== 'varanda' ? 'to20' : 'to10d', p, z, {
        va: ['cozinha', 'servico'].includes(c.tipo) ? 600 : 200,
        ci: geral(c),
      });
    }
  }
  // interruptores: do lado da maçaneta, no cômodo para onde a porta abre
  const luzes = (c: ComodoG) =>
    itens
      .filter((i) => T[i.t]?.mod === 'luz' && i.t !== 'lamp' && i.t !== 'stand' && G.comodo(i.x, i.y)?.id === c.id)
      .map((i) => i.id);
  const comando = new Set(
    todos()
      .filter(ehInterruptor)
      .flatMap((i) => i.cmd || []),
  );
  const inter = (c: ComodoG, x: number, y: number, onde = c) => {
    const ids = luzes(c).filter((i) => !comando.has(i));
    if (!ids.length) return;
    const { p } = perto(
      lugares(G, onde),
      x,
      y,
      (p) => !todos().some((i) => T[i.t]?.mod === 'eletrica' && Math.hypot(i.x - p.x, i.y - p.y) < 12),
    );
    if (!p) return;
    ids.forEach((i) => comando.add(i));
    por(ids.length > 1 && ['sala', 'quarto'].includes(c.tipo) ? 'dim' : 'int1', p, 110, {
      n: 'Interruptor: ' + c.nome,
      cmd: ids,
      ci: 'c1',
    });
  };
  for (const v of G.vaos) {
    if (v.porta) {
      const { eixo, fechada, arco } = v.porta,
        meio = arco[4]!,
        c = G.comodo(eixo[0] * 0.3 + meio[0] * 0.7, eixo[1] * 0.3 + meio[1] * 0.7),
        k = 14 / v.L;
      if (c) inter(c, fechada[0] + (fechada[0] - eixo[0]) * k, fechada[1] + (fechada[1] - eixo[1]) * k);
    }
    if (v.ab.tipo === 'vidro') {
      const [a, b] = [1, -1].map((s) => G.em(v.c[0] + v.n[0] * s * 20, v.c[1] + v.n[1] * s * 20));
      if (a && b) {
        const [f, d] = a.tipo === 'varanda' ? [a, b] : [b, a];
        if (f.tipo === 'varanda') inter(f, ...v.a, d);
      }
    }
  }
  for (const c of G.comodos)
    if (luzes(c).some((i) => !comando.has(i))) {
      // sem porta própria: perto da passagem para outro cômodo
      const L = lugares(G, c),
        d = (p: Lugar) =>
          Math.min(
            ...G.comodos
              .filter((o) => o.id !== c.id && o.tipo !== 'banheiro')
              .flatMap((o) =>
                o.areas.map((a) =>
                  Math.hypot(Math.max(a.x - p.x, 0, p.x - a.x - a.l), Math.max(a.y - p.y, 0, p.y - a.y - a.p)),
                ),
              ),
          );
      const p = L.sort((a, b) => d(a) - d(b))[0];
      if (p) inter(c, p.x, p.y);
    }
  if (!todos().some((i) => i.t === 'qdc')) {
    const v = G.vaos.find((v) => v.ab.fechada && v.porta);
    if (v?.porta) {
      const { fechada } = v.porta;
      const c =
        G.comodo(v.c[0] + v.n[0] * 20, v.c[1] + v.n[1] * 20) || G.comodo(v.c[0] - v.n[0] * 20, v.c[1] - v.n[1] * 20);
      if (c) {
        const { p } = perto(
          lugares(G, c),
          fechada[0],
          fechada[1] + 30,
          (p) =>
            Math.hypot(p.x - v.c[0], p.y - v.c[1]) > 75 &&
            !todos().some((i) => T[i.t]?.mod === 'eletrica' && Math.hypot(i.x - p.x, i.y - p.y) < 50),
        );
        if (p) por('qdc', { ...p, x: p.x + p.n[0] * 2.5, y: p.y + p.n[1] * 2.5 }, 130, { n: 'Quadro de distribuição' });
      }
    }
  }
  return { itens: add, circuitos: cir };
}
