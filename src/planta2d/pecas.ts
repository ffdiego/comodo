import { T, brilhoDe, cor, divisoes, ehArmario, spots } from '../catalogo';
import { FOLGA_AR } from '../geometria';
import type { Item } from '../modelo/tipos';
import { simbolo } from './simbolos';

export const TIN = '#10153a',
  st = `stroke="${TIN}" stroke-opacity=".55" vector-effect="non-scaling-stroke"`,
  SOM = 'rgba(16,21,58,.16)';
export const escura = (h: string) =>
  parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11 < 135;
const R = (a: number, b: number, e: number, f: number, q: string, k = 2) =>
  `<rect x="${a}" y="${b}" width="${Math.max(0, e)}" height="${Math.max(0, f)}" rx="${k}" fill="${q}" ${st}/>`;
/** Desenho de uma peça vista de cima, centrada na origem. */
export function peca(i: Item): string {
  const w = i.w,
    d = i.d,
    x = -w / 2,
    y = -d / 2,
    c = cor(i.c ?? T[i.t]!.c),
    t = i.t,
    f = T[t]!.f;
  let s = R(x, y, w, d, c);
  if (['bed', 'queen', 'single', 'cbai'].includes(t)) {
    const n = t === 'single' ? 1 : 2,
      g = (w - 6 * (n + 1)) / n;
    s = R(x, y, w, d, '#fff', 4);
    for (let k = 0; k < n; k++) s += R(x + 6 + k * (g + 6), y + 8, g, d * 0.17, '#f4f5fb', 6);
    s +=
      R(x, y + d * 0.32, w, d * 0.68, c, 4) +
      `<path d="M${x} ${y + d * 0.42}h${w}" ${st}/>` +
      R(x, y, w, 5, '#dba868', 1);
  } else if (['sofa', 'sofa3', 'sofabed', 'arm', 'armp'].includes(t)) {
    const a = Math.min(16, w * 0.16),
      n = t.startsWith('arm') ? 1 : t === 'sofa3' ? 3 : 2,
      g = (w - 2 * a) / n;
    s = R(x, y, w, d, c, 8) + R(x + a, y, w - 2 * a, d * 0.24, SOM, 5);
    for (let k = 0; k < n; k++) s += R(x + a + k * g, y + d * 0.24, g, d * 0.74, '#ffffff40', 6);
  } else if (t === 'sofal') {
    const e = Math.min(90, d * 0.6);
    s =
      `<path d="M${x + 8} ${y}H${-x - 8}Q${-x} ${y} ${-x} ${y + 8}V${-y - 8}Q${-x} ${-y} ${-x - 8} ${-y}H${-x - 78}V${y + e}H${x + 8}Q${x} ${y + e} ${x} ${y + e - 8}V${y + 8}Q${x} ${y} ${x + 8} ${y}Z" fill="${c}" ${st}/>` +
      R(x + 16, y, w - 30, 21, SOM, 5) +
      R(x + 16, y + 21, w - 94, e - 22, '#ffffff40', 6) +
      R(-x - 77, y + 21, 62, d - 23, '#ffffff40', 6);
  } else if (t === 'rug')
    s = `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="${c}" ${st}/><rect x="${x + 8}" y="${y + 8}" width="${Math.max(0, w - 16)}" height="${Math.max(0, d - 16)}" fill="none" ${st} stroke-dasharray="6 5"/>`;
  else if (t === 'rugr')
    s = `<ellipse rx="${w / 2}" ry="${d / 2}" fill="${c}" ${st}/><ellipse rx="${w * 0.4}" ry="${d * 0.4}" fill="none" ${st} stroke-dasharray="6 5"/>`;
  else if (t === 'flip' || t === 'flipm' || t === 'crt')
    s += R(x + w * 0.12, y + d * 0.55, w * 0.76, d * 0.14, '#3fb6d9', 1);
  else if (t === 'espr') s += R(x + 3, y + d * 0.55, w - 6, d * 0.38, '#3b3f52', 1);
  else if (t === 'rack') s += R(x + w * 0.1, y + 5, w * 0.8, 6, TIN, 1);
  else if (['ward', 'shelf', 'dress', 'cab', 'cabs', 'cabh', 'gab', 'buffet', 'torre'].includes(t)) {
    const n = Math.max(1, Math.round(w / 70));
    for (let k = 1; k < n; k++) s += `<path d="M${x + (w * k) / n} ${y}v${d}" ${st}/>`;
    s += `<path d="M${x} ${y + d - 5}h${w}" ${st}/>`;
    if (t === 'cabh') s = `<g opacity=".72">${s}<path d="M${x} ${y}L${-x} ${-y}" ${st} stroke-dasharray="5 4"/></g>`;
  } else if (['round', 'stool', 'lix', 'cesto', 'airf', 'puff'].includes(t))
    s = `<ellipse rx="${w / 2}" ry="${d / 2}" fill="${c}" ${st}/>`;
  else if (['chair', 'office', 'officeh', 'lounge'].includes(t))
    s = R(x, y + 4, w, d - 4, c, t.startsWith('office') ? w / 2 : 7) + R(x + 3, y, w - 6, 8, c, 4);
  else if (t === 'plant' || t === 'vaso' || t === 'jibo') {
    s = `<circle r="${w * 0.28}" fill="#dba868" ${st}/>`;
    for (let k = 0; k < 7; k++)
      s += `<ellipse cx="0" cy="${-d * 0.29}" rx="${w * 0.12}" ry="${d * 0.23}" fill="${c}" ${st} transform="rotate(${k * 51.4})"/>`;
  } else if (t === 'stove')
    s += [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]
      .map(([a, b]) => `<circle cx="${a * w * 0.23}" cy="${b * d * 0.2 - 2}" r="${w * 0.14}" fill="#3b3f52"/>`)
      .join('');
  else if (t === 'wash' || t === 'lava2') s += `<circle cy="4" r="${Math.min(w, d) * 0.33}" fill="${SOM}" ${st}/>`;
  else if (t === 'fridge') s += `<path d="M${x} ${y + d - 7}h${w}M${x + 7} ${y + d - 7}v7" ${st}/>`;
  else if (t === 'robo' || t === 'roboe') {
    const r = Math.min(w, d) / 2 - 0.5;
    s =
      (t === 'robo' ? R(-w * 0.19, y, w * 0.38, 9, c) : R(x, y, w, d * 0.6, c)) +
      `<circle cy="${-y - r - 0.5}" r="${r}" fill="${c}" ${st}/><circle cy="${-y - r - 0.5}" r="${r * 0.26}" fill="${TIN}"/>`;
  } else if (t === 'metal') {
    for (let k = 0; k < 4; k++) s += R(x + ((w - 4) * k) / 3, y, 4, d, '#1d1f26', 0);
  } else if (t === 'varal') {
    s = `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="transparent" ${st}/>`;
    for (let k = 1; k < 6; k++) s += `<path d="M${x} ${y + (d * k) / 6}h${w}" ${st}/>`;
  } else if (t === 'mon24' || t === 'mon242') {
    const n = t === 'mon242' ? 2 : 1;
    s =
      `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="transparent"/>` +
      R(-w * 0.2, y, w * 0.4, d * 0.8, '#5b6490');
    for (let k = 0; k < n; k++) s += R(x + (k * w) / n + 0.5, y + d * 0.35, w / n - 1, 5, c, 1);
  } else if (t === 'tecl')
    s += `<path d="M${x + 2} ${y + d * 0.35}h${w - 4}M${x + 2} ${y + d * 0.65}h${w - 4}" stroke="#fff" stroke-opacity=".5" stroke-dasharray="2.4 1"/>`;
  else if (t === 'mouse') s += `<ellipse cx="${w * 0.31}" cy="${d * 0.05}" rx="3.4" ry="6" fill="#fff" ${st}/>`;
  else if (ehArmario(i)) {
    const arm = divisoes(i),
      soma = arm.reduce((v, q) => v + q.l, 0);
    let q = x;
    for (const u of arm.slice(0, -1)) s += `<path d="M${(q += (u.l / soma) * w)} ${y}v${d}" ${st}/>`;
    s += `<path d="M${x} ${y + d - 4}h${w}" ${st}/>`;
    if (T[t]!.z > 0) s = `<g opacity=".72">${s}<path d="M${x} ${y}L${-x} ${-y}" ${st} stroke-dasharray="5 4"/></g>`;
  } else if (t === 'cook') {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        s += `<circle cx="${a * w * 0.25}" cy="${b * d * 0.21 - d * 0.07}" r="7" fill="none" stroke="#b9bec8" stroke-width="2"/>`;
  } else if (t === 'cuba')
    s =
      R(x, y, w, d, c, 5) +
      R(x + 3, y + 8, w - 6, d - 11, '#8b929e', 6) +
      `<path d="M0 ${y + 3}v16" stroke="#1d1f26" stroke-width="3" stroke-linecap="round"/>`;
  else if (t === 'vdiv' || t === 'boxv')
    s =
      `<rect x="${x}" y="${y - 6}" width="${w}" height="${d + 12}" fill="transparent"/>` +
      (t === 'vdiv'
        ? R(x, -1.5, w, 3, '#9cc7f5', 0)
        : R(x, -2.5, w * 0.53, 2.5, '#9cc7f5', 0) + R(-w * 0.03, 0, w * 0.53, 2.5, '#9cc7f5', 0));
  else if (t === 'crib') s += R(x + 6, y + 6, w - 12, d - 12, '#fff', 4);
  // luminárias
  else if (t === 'track') {
    s =
      `<rect x="${x - 8}" y="${y - 12}" width="${w + 16}" height="${d + 24}" fill="transparent"/>` +
      R(x, y, w, d, c, 1);
    for (const [k, q] of spots(i).entries())
      s += i.m
        ? `<circle cx="${q}" r="6" fill="${c}" stroke="#fff" stroke-width="1.5"/>`
        : R(q - 4, -2, 8, 16, c, 2) +
          `<rect x="${q - 4}" y="12" width="8" height="3" fill="${brilhoDe(i, k) ? '#ffc766' : '#8a8d99'}"/>`;
  } else if (t === 'cord') {
    s = `<rect x="${x}" y="${y - 10}" width="${w}" height="${d + 20}" fill="transparent"/><path d="M${x} 0H${-x}" stroke="${c}" stroke-width="1.5"/>`;
    for (let q = x + 10; q < -x; q += 22)
      s += `<circle cx="${q}" r="4" fill="${i.off ? '#8a8d99' : '#ffc766'}" ${st}/>`;
  } else if (t === 'neon' || t === 'neonc')
    s =
      `<rect x="${x}" y="${y - 8}" width="${w}" height="${d + 16}" fill="transparent"/>` +
      R(x, y, w, d, i.off ? '#8a8d99' : c, 1);
  else if (t === 'arco')
    s =
      `<path d="M${x + 15} 0H${-x - 16}" stroke="${TIN}" stroke-width="2"/><circle cx="${x + 15}" r="13" fill="${c}" ${st}/>` +
      `<circle cx="${-x - 16}" r="15" fill="${i.off ? '#8a8d99' : '#ffc766'}" ${st}/>`;
  else if (t === 'led' || t === 'ledb')
    s =
      `<rect x="${x}" y="${y - 9}" width="${w}" height="${d + 18}" fill="transparent"/>` +
      R(x, y, w, d, i.off ? '#8a8d99' : '#ffc766', 1);
  else if (T[t]!.mod === 'luz') {
    const r = Math.max(8, w / 2);
    s = `<circle r="${r}" fill="${c}" stroke="${escura(c) ? '#fff' : TIN}" stroke-width="1.5"/><circle r="${r * 0.5}" fill="${i.off ? '#8a8d99' : '#ffc766'}" stroke="${TIN}" stroke-width=".6"/>`;
  } else if (T[t]!.mod === 'eletrica') s = simbolo(i);
  // peças fixas
  else if (t === 'fxbox')
    s = `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="#dfeaf6" fill-opacity=".6"/><path d="M${x} ${d / 2}H${-x}" stroke="#7d86ad" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${(i.m ? 1 : -1) * (w / 2 - 20)}" r="8" fill="#fff" stroke="#7d86ad"/>`;
  else if (t === 'fxvas')
    s = `<g fill="#fff" stroke="#7d86ad"><rect x="${x}" y="${y}" width="${w}" height="18" rx="3"/><ellipse cy="${d * 0.13}" rx="${w * 0.46}" ry="${d * 0.34}"/><ellipse cy="${d * 0.15}" rx="${w * 0.3}" ry="${d * 0.24}" fill="#e3e8f5"/></g>`;
  else if (t === 'fxchu') {
    s = `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="#fff" stroke="#7d86ad"/>`;
    for (let k = 1; k < 6; k++) s += `<path d="M${x + (w * k) / 6} ${y + 5}V${-y - 5}" stroke="#7d86ad"/>`;
  } else if (t === 'fxven')
    s =
      `<rect x="${x}" y="${d / 2}" width="${w}" height="${FOLGA_AR}" fill="#2f9bd6" fill-opacity=".16" stroke="#2f9bd6" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="#2f9bd6"/><path d="M0 ${d / 2 + 5}v15m-4 -5l4 5l4 -5" fill="none" stroke="#2f9bd6" stroke-width="2"/>`;
  else if (T[t]!.mod === 'fixo')
    s =
      `<rect x="${x}" y="${y}" width="${w}" height="${d}" rx="3" fill="#fff" stroke="#7d86ad"/>` +
      (t === 'fxban'
        ? ''
        : `<rect x="${-Math.min(24, w * 0.34)}" y="${-d * 0.3}" width="${2 * Math.min(24, w * 0.34)}" height="${d * 0.66}" rx="8" fill="#e3e8f5" stroke="#7d86ad"/>`);
  return f.includes('w') && T[t]!.mod === 'moveis' && !['cabh', 'gab', 'espa'].includes(t)
    ? s + `<rect x="${x}" y="${y - 4}" width="${w}" height="${d + 8}" fill="transparent"/>`
    : s;
}
