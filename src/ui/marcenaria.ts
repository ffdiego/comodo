import { T, cor, divisoes, rodape } from '../catalogo';
import { editar } from '../estado/historico';
import { atualizar } from '../estado/loja';
import {
  FRENTES,
  MAX_PARTES,
  maisColuna,
  maisVao,
  medir,
  menosColuna,
  menosVao,
  mudarVao,
  vaosDoArmario,
  type VaoMedido,
} from '../modelo/marcenaria';
import { num } from '../modelo/texto';
import type { Coluna, Frente, Item } from '../modelo/tipos';
import { escura } from '../planta2d/pecas';

/** Vão escolhido no desenho: armário, coluna e posição de cima para baixo. */
let escolhido = { id: '', c: 0, k: 0 };
const altura = (i: Item) => i.h || T[i.t]!.h;
const vaos = (i: Item) => vaosDoArmario(divisoes(i), i.w, altura(i), rodape(i));
function atual(i: Item): VaoMedido {
  if (escolhido.id !== i.id) escolhido = { id: i.id, c: 0, k: 0 };
  const L = vaos(i);
  const v = L.find((q) => q.c === escolhido.c && q.k === escolhido.k) ?? L.find((q) => q.c === escolhido.c) ?? L[0]!;
  escolhido = { id: i.id, c: v.c, k: v.k };
  return v;
}

/** O armário visto de frente. Cada vão pode ser clicado. */
export function frenteDoArmario(i: Item): string {
  const h = altura(i);
  const { w } = i;
  const c = cor(i.c ?? T[i.t]!.c);
  const risco = escura(c) ? '#fff' : '#10153a';
  const sel = atual(i);
  const e = Math.max(w / 290, h / 260);
  const ret = (x: number, y: number, l: number, a: number, extra: string) =>
    `<rect x="${x}" y="${y}" width="${Math.max(0, l)}" height="${Math.max(0, a)}" ${extra}/>`;
  const pe = rodape(i);
  let s = pe ? ret(1, h - pe, w - 2, pe, 'fill="#15171d"') : '';
  let marca = '';
  for (const q of vaos(i)) {
    const [x, y, l, a] = [q.x0, h - q.z1, q.x1 - q.x0, q.z1 - q.z0];
    let g = ret(x, y, l, a, `fill="${c}" stroke="${risco}" stroke-width="${1.6 * e}"`);
    if (q.v.f === 'vazado') g += ret(x + 2 * e, y + 2 * e, l - 4 * e, a - 4 * e, 'fill="#000" fill-opacity=".45"');
    else {
      const folhas = l > 60 ? 2 : 1;
      const m = l / folhas;
      let d = folhas > 1 ? `M${x + m} ${y}v${a}` : '';
      // convenção de desenho: o bico do triângulo aponta para a dobradiça
      for (let k = 0; k < folhas; k++) {
        const o = x + k * m;
        const [bico, lado] = k ? [o + m, o] : [o, o + m];
        d += `M${lado} ${y}L${bico} ${y + a / 2}L${lado} ${y + a}`;
      }
      g += `<path d="${d}" fill="none" stroke="${risco}" stroke-opacity=".6" stroke-width="${e}"/>`;
    }
    const nome = FRENTES.find(([f]) => f === q.v.f)![1];
    s += `<g data-vao="${q.c},${q.k}"><title>${nome}, ${num(l)} × ${num(a)} cm</title>${g}</g>`;
    if (q.c === sel.c && q.k === sel.k)
      marca = ret(x + e, y + e, l - 2 * e, a - 2 * e, `fill="none" stroke="#ffd24a" stroke-width="${4 * e}"`);
  }
  return `<svg id="armf" viewBox="${-2 * e} ${-2 * e} ${w + 4 * e} ${h + 4 * e}" role="group" aria-label="Armário visto de frente">${s}<g pointer-events="none">${marca}</g></svg>`;
}

/** Parte das propriedades que só o armário sob medida tem. */
export function fichaArmario(i: Item, edita: boolean): string {
  const q = atual(i);
  const arm = divisoes(i);
  const col = arm[q.c]!;
  const acao = (a: string, nome: string, pode: boolean) =>
    `<button data-arm="${a}" ${pode ? '' : 'disabled'}>${nome}</button>`;
  const medida = (id: string, nome: string, v: number, pode: boolean) =>
    `<label>${nome}<input id="${id}" type="number" inputmode="decimal" step="any" value="${Math.round(v * 10) / 10}" ${pode ? '' : 'disabled'}></label>`;
  return (
    `<h3>Divisórias</h3>${edita ? '<p class="nota">Toque em um vão para mudar só ele.</p>' : ''}${frenteDoArmario(i)}` +
    `<div class="bt ed">${FRENTES.map(([k, n]) => `<button data-arm="frente" data-v="${k}" aria-pressed="${k === q.v.f}">${n}</button>`).join('')}</div>` +
    `<div class="bt ed">${acao('col+', 'Dividir em pé', arm.length < MAX_PARTES)}${acao('vao+', 'Dividir deitado', col.v.length < MAX_PARTES)}${acao('col-', 'Tirar coluna', arm.length > 1)}${acao('vao-', 'Tirar vão', col.v.length > 1)}</div>` +
    `<div class="f d2">${medida('m_l', 'Largura da coluna', q.x1 - q.x0, arm.length > 1)}${medida('m_a', 'Altura do vão', q.z1 - q.z0, col.v.length > 1)}</div>`
  );
}

const gravar = (i: Item, arm: Coluna[], nome = '') => editar(() => (i.arm = arm), nome && nome + i.id);
/** Clique em um vão do desenho ou em um dos botões das divisórias. */
export function cliqueArmario(i: Item, a: string, v: string): void {
  if (a === 'vao') {
    const [c, k] = v.split(',').map(Number) as [number, number];
    escolhido = { id: i.id, c, k };
    return atualizar();
  }
  const { c, k } = atual(i);
  const arm = divisoes(i);
  if (a === 'frente') gravar(i, mudarVao(arm, c, k, { f: v as Frente }));
  else if (a === 'col+') gravar(i, maisColuna(arm, c));
  else if (a === 'col-') gravar(i, menosColuna(arm, c));
  else if (a === 'vao+') gravar(i, maisVao(arm, c, k));
  else if (a === 'vao-') gravar(i, menosVao(arm, c, k));
}
/** Largura da coluna (m_l) ou altura do vão (m_a) digitada. */
export function digitarArmario(i: Item, id: string, valor: string): void {
  const cm = parseFloat(valor);
  if (!(cm >= 1 && cm <= 800)) return;
  const { c, k } = atual(i);
  const arm = divisoes(i);
  if (id === 'm_l') {
    const pesos = arm.map((q) => q.l);
    const l = medir(pesos, i.w, c, cm);
    return gravar(
      i,
      arm.map((q, j) => ({ ...q, l: l[j]! })),
      id,
    );
  }
  const pesos = arm[c]!.v.map((q) => q.a);
  const a = medir(pesos, altura(i) - rodape(i), k, cm);
  gravar(
    i,
    arm.map((q, j) => (j === c ? { ...q, v: q.v.map((v, n) => ({ ...v, a: a[n]! })) } : q)),
    id,
  );
}
