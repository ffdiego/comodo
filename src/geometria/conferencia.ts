import { T, temSinal } from '../catalogo';
import type { Aviso, Item, Peca, Poligono, Ponto } from '../modelo/tipos';
import { trocadas } from './apoio';
import type { Geometria } from './derivar';
import { RAD, bb, hit, poly } from './poligonos';

/** altura da base e do topo */
export type Faixa = [number, number];

/** Espaço que uma saída de ar precisa ter livre na frente, em cm. */
export const FOLGA_AR = 30;

// conferência dos móveis: devolve [id, texto]
export function conferir(G: Geometria, itens: Item[], faixa: (i: Peca) => Faixa): Aviso[] {
  const o: Aviso[] = [],
    fl = (i: Peca, f: string) => temSinal(i.t, f),
    L = itens.filter((i) => T[i.t]?.mod === 'moveis'),
    c = G.caixa;
  const novas = trocadas(L, G.P.fixos);
  const saidas = G.P.fixos
    .filter((f) => f.t === 'fxven')
    .map((f) => {
      const k = f.d / 2 + FOLGA_AR / 2;
      const [x, y] = [f.x - Math.sin(f.r * RAD) * k, f.y + Math.cos(f.r * RAD) * k];
      return { nome: f.n, z: faixa(f), frente: poly({ ...f, x, y, d: FOLGA_AR }) };
    });
  const casa = [...G.pecas, ...G.blocos].map((p) => p.poly),
    jan = G.vaos.filter((v) => v.ab.tipo === 'janela');
  L.forEach((i, k) => {
    const p = poly(i),
      b = bb(p),
      z = faixa(i);
    if (b[2] < c[0] || b[0] > c[2] || b[3] < c[1] || b[1] > c[3]) {
      o.push([i.id, i.n + ' está fora da planta']);
      return;
    }
    if ([...casa, ...jan.map((v) => v.poly)].some((q) => hit(p, q)))
      o.push([i.id, i.n + ' atravessa uma parede ou shaft']);
    if (fl(i, 'p')) return;
    for (const v of G.vaos) {
      if (v.porta && z[0] < (v.ab.h || 210) && hit(p, v.porta.arco)) o.push([i.id, i.n + ' atrapalha: ' + v.ab.nome]);
      if (v.ab.tipo === 'janela' && z[1] > (v.ab.peitoril ?? 0) + 25 && z[0] < (v.ab.peitoril ?? 0) + (v.ab.h ?? 0)) {
        const f = v.fora ? -1 : 1,
          n = v.fora || v.n,
          a = v.e / 2,
          q: Poligono = [
            v.a,
            v.b,
            [v.b[0] + n[0] * f * (a + 20), v.b[1] + n[1] * f * (a + 20)],
            [v.a[0] + n[0] * f * (a + 20), v.a[1] + n[1] * f * (a + 20)],
          ];
        if (!fl(i, 'g') && hit(p, q)) o.push([i.id, i.n + ' tapa: ' + v.ab.nome]);
      }
      if (v.ab.tipo === 'vidro' && z[0] < 200) {
        // basta uma folha com 60 cm livres
        const pr = (i2: Peca): Ponto | null => {
          const s = poly(i2).map((q) => (q[0] - v.a[0]) * v.u[0] + (q[1] - v.a[1]) * v.u[1]),
            d = poly(i2).map((q) => Math.abs((q[0] - v.c[0]) * v.n[0] + (q[1] - v.c[1]) * v.n[1]));
          return Math.min(...d) < 25 && Math.max(...s) > 0 && Math.min(...s) < v.L
            ? [Math.max(0, Math.min(...s)), Math.min(v.L, Math.max(...s))]
            : null;
        };
        if (!pr(i)) continue;
        const R = L.filter((j) => !fl(j, 'p'))
          .map(pr)
          .filter((q) => q !== null)
          .sort((a, b) => a[0] - b[0]);
        let y = 0,
          m = 0;
        for (const r of R) {
          m = Math.max(m, r[0] - y);
          y = Math.max(y, r[1]);
        }
        m = Math.max(m, v.L - y);
        if (m < 60 && !o.some((q) => q[2] === v.ab.id))
          o.push([i.id, `${v.ab.nome}: sobram só ${Math.round(m)} cm para passar`, v.ab.id]);
      }
    }
    if (!fl(i, 'x'))
      for (const s of saidas)
        if (Math.min(z[1], s.z[1]) - Math.max(z[0], s.z[0]) > 1 && hit(p, s.frente))
          o.push([i.id, i.n + ' tampa: ' + s.nome]);
    for (const f of G.P.fixos)
      if (!novas.has(f.id) && !fl(f, 'x') && hit(p, poly(f))) {
        const q = faixa(f);
        if (Math.min(z[1], q[1]) - Math.max(z[0], q[0]) > 1) o.push([i.id, i.n + ' está sobre: ' + f.n]);
      }
    for (const j of L.slice(k + 1)) {
      if (fl(j, 'p') || fl(i, 'r') || fl(j, 'r') || (fl(i, 'c') && fl(j, 'm')) || (fl(i, 'm') && fl(j, 'c'))) continue;
      const q = faixa(j);
      if (Math.min(z[1], q[1]) - Math.max(z[0], q[0]) > 1 && hit(p, poly(j)))
        o.push([i.id, i.n + ' e ' + j.n + ' se sobrepõem']);
    }
  });
  return o;
}
