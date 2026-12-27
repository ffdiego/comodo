import { T, brilhoDe, lmBase, spots } from '../catalogo';
import { RAD, type Geometria } from '../geometria';
import type { Item } from '../modelo/tipos';

// luz na planta: círculos recortados pelas paredes
type Foco = [x: number, y: number, raio: number];
function focos(i: Item): Foco[] {
  const o: Foco[] = [],
    a = i.r * RAD,
    at = (x: number, y: number, r: number) =>
      o.push([i.x + x * Math.cos(a) - y * Math.sin(a), i.y + x * Math.sin(a) + y * Math.cos(a), r]),
    g = Math.sqrt((i.lm || lmBase(i.t)) / lmBase(i.t)),
    f = Math.max(0.5, Math.min(1.8, g)) * Math.sqrt(brilhoDe(i));
  if (i.off) return o;
  if (i.t === 'track')
    spots(i).forEach((q, k) => {
      const b = brilhoDe(i, k);
      if (b) at(q, i.m ? 0 : 32, (i.m ? 85 : 95) * Math.max(0.5, Math.min(1.8, g)) * Math.sqrt(b));
    });
  else if (i.t === 'pend') at(0, 0, 120 * f);
  else if (['globo', 'papel', 'palha'].includes(i.t)) at(0, 0, 130 * f);
  else if (i.t === 'sput') at(0, 0, 180 * f);
  else if (i.t === 'arco') at(i.w / 2 - 16, 0, 125 * f);
  else if (i.t === 'neon' || i.t === 'neonc') at(0, 10, 70 * f);
  else if (i.t === 'plaf') at(0, 0, 190 * f);
  else if (i.t === 'spot') at(0, 0, 80 * f);
  else if (i.t === 'lamp') at(0, 0, 90 * f);
  else if (i.t === 'stand') at(0, 0, 150 * f);
  else if (i.t === 'arand') at(0, 10, 85 * f);
  else for (let q = -i.w / 2 + 15; q < i.w / 2; q += 35) at(q, 0, (i.t === 'cord' ? 70 : 58) * f);
  return o;
}
/** Camada da noite: escurece os cômodos e abre as áreas iluminadas. */
export function escuro(G: Geometria, itens: Item[]): string {
  let m = '',
    g = '',
    d = '',
    n = 0;
  const c = G.caixa,
    com = new Set<string>(),
    por = (x: number, y: number, r: number) => {
      const A = G.alcance(x, y),
        P: string[] = [];
      for (let k = 0; k < G.N; k += 4) {
        const a = ((k + 0.5) / G.N - 0.5) * 2 * Math.PI,
          q = Math.min(r, Math.max(A[k]!, 1));
        P.push((x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1));
      }
      const id = n++;
      d += `<radialGradient id="ma${id}" href="#lm" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"/><radialGradient id="mb${id}" href="#lg" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"/>`;
      m += `<polygon points="${P.join(' ')}" fill="url(#ma${id})"/>`;
      g += `<polygon points="${P.join(' ')}" fill="url(#mb${id})"/>`;
    };
  for (const i of itens)
    if (T[i.t]?.mod === 'luz') {
      const r = G.comodo(i.x, i.y);
      if (r) com.add(r.id);
      focos(i).forEach((q) => por(...q));
    }
  for (const r of G.comodos) if (!com.has(r.id) && r.tipo !== 'varanda' && r.area > 1.5) por(...r.centro, 170);
  const chao =
    G.comodos
      .flatMap((r) => r.areas.map((a) => `<rect x="${a.x}" y="${a.y}" width="${a.l}" height="${a.p}"/>`))
      .join('') +
    G.vaos
      .filter((v) => ['porta', 'vao'].includes(v.ab.tipo) && !v.ab.fechada)
      .map((v) => `<polygon points="${v.poly.map((q) => q.join()).join(' ')}"/>`)
      .join('');
  return `<defs><clipPath id="cc">${chao}</clipPath><radialGradient id="lm"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".45" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="lg"><stop offset="0" stop-color="#ffb14d" stop-opacity=".34"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>${d}<mask id="nm" maskUnits="userSpaceOnUse" x="${c[0] - 5}" y="${c[1] - 5}" width="${c[2] - c[0] + 10}" height="${c[3] - c[1] + 10}"><rect x="${c[0] - 5}" y="${c[1] - 5}" width="${c[2] - c[0] + 10}" height="${c[3] - c[1] + 10}" fill="#fff"/>${m}</mask></defs><g pointer-events="none"><g mask="url(#nm)" fill="#0b0d1e" fill-opacity=".74">${chao}</g><g clip-path="url(#cc)">${g}</g></g>`;
}
