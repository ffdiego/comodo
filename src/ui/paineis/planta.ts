import { T } from '../../catalogo';
import { ABAIXO, ACIMA, CORES_FORA, PAREDES, SUPOSTA, VIDROS, aceitaAr, costumaTerAr } from '../../conforto';
import { cortes, e, planta } from '../../estado/loja';
import { escreverPlanta } from '../../modelo/arquivo';
import { dec, esc, num } from '../../modelo/texto';
import type { Comodo, Construcao, Parede } from '../../modelo/tipos';
import { grade, soVer, titulo } from './partes';

const nomes = (o: Record<string, string | { n: string }>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : v.n]));
const CAMPOS: [keyof Construcao, string, Record<string, string>][] = [
  ['externas', 'Paredes de fora', nomes(PAREDES)],
  ['internas', 'Paredes de dentro', nomes(PAREDES)],
  ['cor', 'Pintura de fora', nomes(CORES_FORA)],
  ['vidro', 'Vidros', nomes(VIDROS)],
  ['acima', 'Em cima', ACIMA],
  ['abaixo', 'Embaixo', ABAIXO],
];
/** De que a casa é feita. O que ninguém informou aparece como suposição. */
const construcao = (k: Construcao = {}) =>
  `<h3>Construção</h3><p class="nota">Vale para as contas de Conforto. Uma parede diferente das outras se muda nas medidas dela.</p>${CAMPOS.map(
    ([c, n, L]) =>
      `<label>${n}<select data-cons="${c}" ${e.edita ? '' : 'disabled'}><option value="">Suposto: ${esc(L[SUPOSTA[c]]!)}</option>${Object.entries(
        L,
      )
        .map(([v, t]) => `<option value="${v}" ${k[c] === v ? 'selected' : ''}>${esc(t)}</option>`)
        .join('')}</select></label>`,
  ).join('')}`;

/** Onde dá para pôr ar-condicionado: nem toda obra deixa circuito e passagem para ele. */
const ondeVaiAr = (L: Comodo[]) => {
  const quais = L.filter((c) => c.ar != null || costumaTerAr(c.tipo));
  if (!quais.length) return '';
  return `<p>Cômodos que podem ter ar-condicionado</p>${quais
    .map(
      (c) =>
        `<label class="lin"><input type="checkbox" data-poear="${esc(c.id)}" ${aceitaAr(c) ? 'checked' : ''} ${e.edita ? '' : 'disabled'}>${esc(c.nome)}</label>`,
    )
    .join('')}`;
};

/** Módulo Planta: partes fixas, cortes e desenho. */
export function painelPlanta(): string {
  const p = planta(),
    li = (o: { id: string; nome?: string; n?: string }, t: string) =>
      `<div class="li"><button class="n" data-el="${esc(o.id)}">${esc(o.nome || o.n || o.id)}</button><span class="nota">${t}</span></div>`,
    L = (w: Parede) => Math.round(Math.hypot(w.x2 - w.x1, w.y2 - w.y1));
  return (
    titulo('Planta', 'O que não muda: paredes, aberturas, shafts e louças. Clique em uma parte para ver as medidas.') +
    (e.edita
      ? `<div class="bt"><button id="trava" aria-pressed="${e.destravada}">${e.destravada ? 'Travar a planta' : 'Destravar para editar'}</button></div>`
      : soVer) +
    (e.destravada && e.edita
      ? `<h3>Desenhar</h3><div class="chips">${[
          ['parede', 'Parede'],
          ['porta', 'Porta'],
          ['janela', 'Janela'],
          ['vidro', 'Porta de vidro'],
          ['vao', 'Vão'],
          ['guarda', 'Guarda-corpo'],
          ['comodo', 'Cômodo'],
        ]
          .map(([k, n]) => `<button data-f="${k}" aria-pressed="${e.ferramenta === k}">${n}</button>`)
          .join(
            '',
          )}<button data-bloco="shaft">Shaft</button><button data-bloco="sanca">Sanca</button></div><div class="f d2"><label>Pé-direito (cm)<input id="pd" type="number" min="200" max="600" value="${p.peDireito}"></label><label>Nome<input id="pn" maxlength="60" value="${esc(p.nome)}"></label></div><h3>Peças fixas</h3>${grade((k) => T[k]!.mod === 'fixo')}`
      : '') +
    `<h3>Cortes</h3>${
      cortes()
        .map(
          (c) =>
            `<div class="li"><button class="n" data-el="${esc(c.id)}">${esc(c.nome)}</button><span><button data-corte="${esc(c.id)}" aria-pressed="${e.corte === c.id}">Ver</button></span></div>`,
        )
        .join('') || '<p class="nota">Vistas de frente, em 2D, a partir de uma linha na planta.</p>'
    }${e.edita ? `<div class="bt"><button data-f="corte" aria-pressed="${e.ferramenta === 'corte'}">Desenhar um corte</button></div>` : ''}` +
    construcao(p.construcao) +
    ondeVaiAr(p.comodos) +
    `<h3>Cômodos</h3>${e.G.comodos.map((c) => li(c, dec(c.area) + ' m²')).join('')}<h3>Paredes</h3>${p.paredes.map((w) => li(w, L(w) + ' cm')).join('')}<h3>Aberturas</h3>${p.aberturas.map((a) => li(a, `${num(a.l)} × ${num(a.h || 212)} cm`)).join('')}<h3>Louças, shafts e sancas</h3>${p.fixos.map((f) => li(f, `${num(f.w)} × ${num(f.d)} cm`)).join('')}${p.blocos.map((b) => li(b, `${num(b.l)} × ${num(b.p)} cm`)).join('')}` +
    (p.notas ? `<h3>Observações</h3><p class="nota">${esc(p.notas)}</p>` : '') +
    `<details id="dj"><summary>Planta em texto (JSON)</summary><p class="nota">É o mesmo conteúdo do arquivo da planta. Para trocar de planta, use Plantas e versões, no alto.</p><textarea id="pj" rows="9" readonly aria-label="Planta em JSON">${esc(escreverPlanta(p))}</textarea><div class="bt"><button id="pcopia">Copiar</button></div></details>`
  );
}
