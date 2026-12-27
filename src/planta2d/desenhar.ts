import { PISO, PISOS, T, cor, corDaTinta, temSinal, tintaDaFace } from '../catalogo';
import {
  BARRA,
  PASSO,
  barrasDaGrade,
  bb,
  faces,
  folgas,
  pontas,
  poly,
  trocadas,
  type Geometria,
  type Limpeza,
} from '../geometria';
import { esc } from '../modelo/texto';
import { retaDoCorte } from '../geometria';
import type { Caixa, Corte, Item, Modulo, Piso, Poligono, Ponto } from '../modelo/tipos';
import { FAIXA_PISO } from '../sol/incidencia';
import { escuro } from './luz';
import { TIN, escura, peca } from './pecas';

export interface Estado2D {
  G: Geometria;
  itens: Item[];
  sel: string | null;
  modo: Modulo;
  noite: boolean;
  /** onde o sol bate no piso: x, y e largura de cada faixa */
  sol?: [number, number, number][];
  /** piso de cada cômodo */
  piso: Record<string, Piso>;
  acab?: Record<string, string>;
  /** peças com aviso */
  alerta?: Set<string>;
  /** linhas de corte à mostra, e qual está aberta */
  cortes?: Corte[];
  corte?: string;
  /** mostra as pontas de puxar na peça selecionada */
  puxar?: boolean;
  /** por onde o robô aspirador escolhido passa */
  robo?: Limpeza | null;
  /** não escreve o nome e o tamanho dos cômodos */
  semNomes?: boolean;
  /** régua: um ou dois pontos */
  medida?: Ponto[] | null;
  /** desenho em andamento de parede ou cômodo */
  rascunho?: { t: string | null; p: Ponto[] } | null;
}

/** O piso que o robô limpa e o que fica sem limpar, nos cômodos à mostra. */
function rastro(R: Limpeza, G: Geometria): string {
  const todos = G.comodos.length === G.casa.length;
  const visto = new Set(G.casa.flatMap((c, n) => (G.comodos.some((q) => q.id === c.id) ? [n + 1] : [])));
  const d = ['', '', ''];
  const valor = (x: number, y: number) => {
    if (x >= R.nx) return 0;
    const k = y * R.nx + x;
    return todos || visto.has(R.onde[k]!) ? R.piso[k]! : 0;
  };
  for (let y = 0; y < R.ny; y++)
    for (let x = 0; x < R.nx;) {
      const v = valor(x, y);
      const ini = x++;
      while (x < R.nx && valor(x, y) === v) x++;
      if (v) d[v] += `M${R.x0 + ini * PASSO} ${R.y0 + y * PASSO}h${(x - ini) * PASSO}v${PASSO}h${(ini - x) * PASSO}z`;
    }
  return `<g pointer-events="none" shape-rendering="crispEdges"><path d="${d[2]}" fill="#0f9f8f" fill-opacity=".42"/><path d="${d[1]}" fill="#e5344a" fill-opacity=".6"/></g>`;
}

/** Conteúdo do SVG da planta. k = cm por pixel, para textos e linhas manterem o tamanho na tela. */
export function desenhar(E: Estado2D, k: number): string {
  const { G, itens, sel, modo, noite, piso, acab = {}, alerta, medida, rascunho, cortes = [], corte, puxar, robo } = E,
    P = G.P;
  const padraoPiso = (p: string) => {
    const f = PISO[p]!;
    const [l, a] = p === 'p' ? [60, 60] : p === 'q' ? [400, 400] : [120, 18];
    return `<pattern id="fl-${p}" width="${l}" height="${a * 2}" patternUnits="userSpaceOnUse"><rect width="${l}" height="${a * 2}" fill="${f[0]}"/><path d="M0 0H${l}M0 ${a}H${l}M0 0V${a}M${l / 2} ${a}V${a * 2}" stroke="${f[1]}" fill="none"/></pattern>`;
  };
  const pol = (p: Poligono, a: string) =>
      `<polygon points="${p.map((q) => q.map((v) => +v.toFixed(1)).join()).join(' ')}" ${a}/>`,
    tx = (x: number, y: number, s: string, z: number, a = '') =>
      `<text x="${x}" y="${y}" font-size="${z * k}" text-anchor="middle" dominant-baseline="middle" ${a}>${esc(s)}</text>`;
  const marca = (id: string) => (id === sel ? ` data-sel="1"` : '');
  let s = `<defs>${PISOS.map(padraoPiso).join('')}<pattern id="ti" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#eef1f8"/><path d="M0 0H30M0 0V30" stroke="#d3d9e8" fill="none"/></pattern><pattern id="ha" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#2447c6" stroke-opacity=".5" stroke-width="1.6"/></pattern><pattern id="gr" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 0H50M0 0V50" stroke="#fff" stroke-opacity=".13" fill="none" vector-effect="non-scaling-stroke"/></pattern></defs><rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#gr)"/>`;
  for (const r of G.comodos) {
    const u = ['banheiro', 'cozinha', 'varanda', 'servico'].includes(r.tipo) ? 'ti' : `fl-${piso[r.id] ?? 'p'}`;
    s +=
      `<g data-el="${esc(r.id)}"${marca(r.id)}>` +
      r.areas
        .map((a) => `<rect x="${a.x - 5}" y="${a.y - 5}" width="${a.l + 10}" height="${a.p + 10}" fill="url(#${u})"/>`)
        .join('') +
      '</g>';
  }
  if (modo === 'planta' && sel) {
    const r = G.comodos.find((r) => r.id === sel);
    if (r)
      s += r.areas
        .map((a) => `<rect x="${a.x}" y="${a.y}" width="${a.l}" height="${a.p}" fill="#ffd24a" fill-opacity=".35"/>`)
        .join('');
  }
  const noSol = (E.sol ?? []).filter(([x, y]) => G.em(x + 1, y + 1));
  if (noSol.length)
    s += `<path pointer-events="none" d="${noSol.map(([x, y, l]) => `M${x} ${y}h${l}v${FAIXA_PISO + 0.2}h${-l}z`).join('')}" fill="#ffc21a" fill-opacity=".62"/>`;
  for (const v of G.vaos) if (['porta', 'vao', 'vidro'].includes(v.ab.tipo)) s += pol(v.poly, 'fill="#e4dfd5"');
  for (const v of G.vaos)
    if (v.porta)
      s += `<path d="M${v.porta.arco[1]}A${v.L} ${v.L} 0 0 ${v.porta.giro > 0 ? 1 : 0} ${v.porta.arco[7]}" fill="none" stroke="#2447c6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/><path d="M${v.porta.eixo}L${v.porta.arco[7]}" stroke="#2447c6" stroke-width="4"/>`;
  const novas = trocadas(itens, P.fixos);
  for (const q of P.fixos)
    if (T[q.t] && (modo === 'planta' || !novas.has(q.id)))
      s += `<g class="it" data-id="${esc(q.id)}" data-el="${esc(q.id)}" transform="translate(${q.x} ${q.y}) rotate(${q.r})">${peca(q)}${q.id === sel ? `<rect x="${-q.w / 2 - 2}" y="${-q.d / 2 - 2}" width="${q.w + 4}" height="${q.d + 4}" fill="none" stroke="#2447c6" stroke-width="3" vector-effect="non-scaling-stroke"/>` : ''}</g>`;
  // pintura: uma tira no chão, do lado do cômodo; a parede cobre o que sobra dela
  const tira = modo === 'pintura' ? 8 : 4;
  for (const { dono, comodo, a, b, n } of faces(G)) {
    const v = tintaDaFace(acab, dono, comodo);
    if (!v) continue;
    const q: Ponto = [n[0] * tira, n[1] * tira];
    s += pol([a, b, [b[0] + q[0], b[1] + q[1]], [a[0] + q[0], a[1] + q[1]]], `fill="${corDaTinta(v)}"`);
  }
  for (const p of G.pecas) {
    s += pol(p.poly, `data-el="${esc(p.parede.id)}" fill="${p.parede.id === sel ? '#ffb800' : TIN}"`);
  }
  for (const b of G.blocos)
    s +=
      `<g data-el="${esc(b.id)}">` +
      pol(b.poly, `fill="${b.id === sel ? '#ffb800' : '#5b6490'}"`) +
      `<path d="M${b.x} ${b.y}l${b.l} ${b.p}M${b.x + b.l} ${b.y}l${-b.l} ${b.p}" stroke="#fff"/></g>`;
  for (const v of G.vaos) {
    const o = v.ab,
      on = o.id === sel;
    const cheio = o.tipo === 'guarda' ? '#fff' : ['janela', 'vidro'].includes(o.tipo) ? '#cfe4ff' : '';
    s += pol(
      v.poly,
      `data-el="${esc(o.id)}" fill="${on ? '#ffb800' : cheio || 'transparent'}" ${cheio ? `stroke="${TIN}"` : ''}`,
    );
    // a grade vista de cima: uma marca por barra
    if (o.tipo === 'guarda')
      s += barrasDaGrade(v.L)
        .map((d) => {
          const [x, y] = [v.c[0] + v.u[0] * d, v.c[1] + v.u[1] * d];
          return `<rect pointer-events="none" x="${x - BARRA / 2}" y="${y - BARRA / 2}" width="${BARRA}" height="${BARRA}" fill="${TIN}" transform="rotate(${v.r} ${x} ${y})"/>`;
        })
        .join('');
  }
  const ordem = (i: Item) => {
    const t = T[i.t]!;
    return t.f.includes('p')
      ? 0
      : t.f.includes('c')
        ? 1
        : t.mod === 'luz'
          ? 5
          : t.mod === 'eletrica'
            ? i.t === 'qdc'
              ? 5.5
              : 6
            : t.f.includes('s')
              ? 3
              : i.t === 'pedra'
                ? 2.5
                : t.z > 80
                  ? 4
                  : 2;
  };
  const L = itens.filter((i) => T[i.t]).sort((a, b) => ordem(a) - ordem(b));
  let ja = false;
  const noturno = noite && !robo && modo !== 'eletrica' && modo !== 'planta' && modo !== 'pintura';
  for (const i of L) {
    const m = T[i.t]!.mod;
    if (m === 'eletrica' && modo !== 'eletrica') continue;
    if (noturno && !ja && ordem(i) >= 5) {
      ja = true;
      s += escuro(G, itens);
    }
    const e = alerta?.has(i.id),
      on = i.id === sel,
      ap =
        modo === 'planta'
          ? 0.22
          : modo === 'pintura' || (modo === 'eletrica' && m !== 'eletrica')
            ? 0.38
            : modo === 'luz' && m !== 'luz'
              ? 0.62
              : 1;
    s += `<g class="it" data-id="${esc(i.id)}" transform="translate(${i.x} ${i.y}) rotate(${i.r})" ${ap < 1 ? `opacity="${ap}"` : ''}>${m === 'eletrica' ? `<g transform="translate(0 ${-i.d / 2}) scale(${Math.min(2, Math.max(1, k * 0.95))}) translate(0 ${i.d / 2})">${peca(i)}</g>` : peca(i)}${e || on ? `<rect x="${-i.w / 2 - 3}" y="${-i.d / 2 - 3}" width="${i.w + 6}" height="${i.d + (m === 'eletrica' ? (i.t === 'qdc' ? 8 : 26) * Math.min(2, Math.max(1, k * 0.95)) : 6)}" fill="${e && !on ? '#e5344a33' : 'none'}" stroke="${e && !on ? '#e5344a' : '#2447c6'}" stroke-width="3" vector-effect="non-scaling-stroke"/>` : ''}</g>`;
  }
  if (noturno && !ja) s += escuro(G, itens);
  if (robo) s += rastro(robo, G);
  for (const b of G.sancas)
    s += pol(
      b.poly,
      `data-el="${esc(b.id)}" fill="url(#ha)" ${b.id === sel ? 'stroke="#ffb800" stroke-width="3"' : ''} ${modo === 'planta' ? '' : 'pointer-events="none"'}`,
    );
  for (const c of cortes) {
    const { n } = retaDoCorte(c),
      viva = c.id === corte || c.id === sel,
      reto = `M${c.x1} ${c.y1}L${c.x2} ${c.y2}`,
      seta = (x: number, y: number) =>
        `M${x} ${y}l${n[0] * 16 * k} ${n[1] * 16 * k}m${(-n[0] * 6 - n[1] * 5) * k} ${(-n[1] * 6 + n[0] * 5) * k}l${(n[0] * 6 + n[1] * 5) * k} ${(n[1] * 6 - n[0] * 5) * k}l${(-n[0] * 6 + n[1] * 5) * k} ${(-n[1] * 6 - n[0] * 5) * k}`,
      setas = seta(c.x1, c.y1) + seta(c.x2, c.y2);
    s +=
      `<g data-corte="${esc(c.id)}" fill="none" stroke-linecap="round"><path d="${reto}" stroke="#000" stroke-opacity="0" stroke-width="${18 * k}" pointer-events="stroke"/>` +
      `<g pointer-events="none"><path d="${reto}${setas}" stroke="${TIN}" stroke-width="${5 * k}"/><path d="${reto}" stroke="${viva ? '#ffd24a' : '#fff'}" stroke-width="${2.4 * k}" stroke-dasharray="${14 * k} ${5 * k} ${3 * k} ${5 * k}"/><path d="${setas}" stroke="${viva ? '#ffd24a' : '#fff'}" stroke-width="${2.4 * k}"/>` +
      (c.id === sel
        ? [c.x1, c.y1, c.x2, c.y2]
            .map((v, j, A) =>
              j % 2
                ? ''
                : `<circle cx="${v}" cy="${A[j + 1]}" r="${7 * k}" fill="#fff" stroke="#2447c6" stroke-width="${3 * k}"/>`,
            )
            .join('')
        : '') +
      `</g></g>`;
  }
  s += '<g pointer-events="none" font-family="Instrument Sans,system-ui,sans-serif" font-weight="600">';
  if (modo === 'eletrica')
    for (const i of L)
      if (i.cmd)
        for (const id of i.cmd) {
          const l = itens.find((q) => q.id === id);
          if (l) {
            const mx = (i.x + l.x) / 2 + (l.y - i.y) * 0.14,
              my = (i.y + l.y) / 2 - (l.x - i.x) * 0.14;
            s += `<path d="M${i.x} ${i.y}Q${mx} ${my} ${l.x} ${l.y}" fill="none" stroke="#c2410c" stroke-width="${i.id === sel ? 2.5 : 1.3}" stroke-dasharray="6 4" stroke-opacity="${!sel || i.id === sel ? 0.9 : 0.35}" vector-effect="non-scaling-stroke"/>`;
          }
        }
  const halo = `paint-order="stroke" stroke="#fff" stroke-width="${4 * k}" stroke-linejoin="round" fill="${TIN}"`;
  const eu = itens.find((i) => i.id === sel),
    meu = eu && G.comodo(eu.x, eu.y)?.id;
  if (modo !== 'eletrica' && !E.semNomes)
    for (const r of G.comodos) {
      if (r.id === meu) continue;
      const m = r.maior,
        t = `${Math.round(m.l)} × ${Math.round(m.p)}`,
        wd = Math.max(r.nome.length * 7.6, t.length * 7) * k;
      if (wd > m.l * 1.05) {
        if (r.nome.length > 9 && 9 * 7.6 * k < m.l && m.p > 60 * k)
          s += ((q) => (q.length > 2 ? [q[0], q.slice(1).join(' ')] : q))(r.nome.split(' '))
            .map((q, j, A) => tx(r.centro[0], r.centro[1] + (j - (A.length - 1) / 2) * 14 * k, q, 12, halo))
            .join('');
        continue;
      }
      s += tx(r.centro[0], r.centro[1] - 7 * k, r.nome, 14, halo) + tx(r.centro[0], r.centro[1] + 8 * k, t, 12, halo);
    }
  const escritos: Caixa[] = [];
  if (modo === 'moveis')
    // de cima para baixo: o nome da peça escondida não passa por cima do da que aparece
    for (const i of [...L].reverse()) {
      if ((k > 1.4 && i.id !== sel) || T[i.t]!.mod !== 'moveis' || /[pcx]/.test(T[i.t]!.f)) continue;
      const b = bb(poly(i)),
        W = b[2] - b[0],
        H = b[3] - b[1],
        v = H > W && i.n.length * 6.6 * k > W,
        av = v ? H : W,
        th = v ? W : H;
      const m = (i.n.length * 6.6 * k) / 2,
        [mx, my] = v ? [8 * k, m] : [m, 8 * k],
        aqui: Caixa = [i.x - mx, i.y - my, i.x + mx, i.y + my];
      if (escritos.some((q) => aqui[0] < q[2] && aqui[2] > q[0] && aqui[1] < q[3] && aqui[3] > q[1])) continue;
      if (i.n.length * 6.6 * k < av - 4 && th > 14 * k) {
        escritos.push(aqui);
        s += tx(
          i.x,
          i.y,
          i.n,
          12,
          `fill="${escura(cor(i.c ?? T[i.t]!.c)) ? '#fff' : TIN}"` +
            (v ? ` transform="rotate(-90 ${i.x} ${i.y})"` : ''),
        );
      }
    }
  for (const c of cortes) {
    // nome perto do começo, do lado de trás da linha
    const { n } = retaDoCorte(c),
      t = Math.min(0.5, (c.nome.length * 4 * k + 14 * k) / (Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1));
    s += tx(c.x1 + (c.x2 - c.x1) * t - n[0] * 14 * k, c.y1 + (c.y2 - c.y1) * t - n[1] * 14 * k, c.nome, 12, halo);
  }
  const cota = (a: number, b: number, c: number, d: number, v: number) => {
    const x = (a + c) / 2,
      y = (b + d) / 2,
      t = v + ' cm',
      w = (t.length * 7 + 10) * k;
    return (
      `<path d="M${a} ${b}L${c} ${d}" stroke="#e5344a" stroke-width="2" vector-effect="non-scaling-stroke"/><rect x="${x - w / 2}" y="${y - 10 * k}" width="${w}" height="${20 * k}" rx="${4 * k}" fill="${TIN}"/>` +
      tx(x, y + k, t, 12, 'fill="#fff"')
    );
  };
  const me = itens.find((i) => i.id === sel);
  if (me && T[me.t] && T[me.t]!.mod !== 'eletrica') {
    const [b, m] = folgas(G, itens, me),
      x = (b[0] + b[2]) / 2,
      y = (b[1] + b[3]) / 2;
    for (const [x1, y1, x2, y2, v] of [
      [b[0] - m.l, y, b[0], y, m.l],
      [b[2], y, b[2] + m.r, y, m.r],
      [x, b[1] - m.t, x, b[1], m.t],
      [x, b[3], x, b[3] + m.b, m.b],
    ] as const)
      if (v > 3 && v < 2e3) s += cota(x1, y1, x2, y2, Math.round(v));
  }
  if (me && puxar && temSinal(me.t, 'e'))
    for (const [x, y] of pontas(me))
      s += `<circle cx="${x}" cy="${y}" r="${7 * k}" fill="#fff" stroke="#2447c6" stroke-width="${3 * k}"/>`;
  if (modo === 'planta') {
    const w = P.paredes.find((w) => w.id === sel);
    if (w)
      s +=
        cota(w.x1, w.y1, w.x2, w.y2, Math.round(Math.hypot(w.x2 - w.x1, w.y2 - w.y1))) +
        [
          [w.x1, w.y1],
          [w.x2, w.y2],
        ]
          .map(
            (q) =>
              `<circle cx="${q[0]}" cy="${q[1]}" r="${7 * k}" fill="#fff" stroke="#2447c6" stroke-width="${3 * k}"/>`,
          )
          .join('');
  }
  if (medida?.length) {
    const [a, b] = medida as [Ponto, Ponto?];
    s += b
      ? cota(...a, ...b, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])))
      : `<circle cx="${a[0]}" cy="${a[1]}" r="${5 * k}" fill="#e5344a"/>`;
  }
  if (rascunho) {
    const [a, b] = rascunho.p as [Ponto, Ponto?];
    if (b)
      s +=
        rascunho.t === 'comodo'
          ? `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(a[0] - b[0])}" height="${Math.abs(a[1] - b[1])}" fill="#ffd24a66" stroke="#ffd24a" stroke-width="${2 * k}"/>` +
            tx((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, `${Math.abs(a[0] - b[0])} × ${Math.abs(a[1] - b[1])}`, 13, halo)
          : cota(...a, ...b, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
    else s += `<circle cx="${a[0]}" cy="${a[1]}" r="${6 * k}" fill="#ffd24a"/>`;
  }
  return s + '</g>';
}
