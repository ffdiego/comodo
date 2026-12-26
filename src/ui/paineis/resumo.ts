import {
  DATA_PRECOS,
  T,
  divisoes,
  ehArmario,
  lmBase,
  moduloDe,
  rodape,
  temPreco,
  wattsBase,
  type ModuloPeca,
} from '../../catalogo';
import { precoAtual, total } from '../../acoes/precos';
import { e, itens, casa, donoDe, planta } from '../../estado/loja';
import { base } from '../../geometria';
import { descreverArmario } from '../../modelo/marcenaria';
import { dec, esc, num, reais } from '../../modelo/texto';
import type { Item } from '../../modelo/tipos';
import { campoPreco, notaPreco } from '../precos';
import { ESTADOS } from '../rotulos';
import { titulo } from './partes';

const divisorias = (i: Item): string =>
  ehArmario(i) ? descreverArmario(divisoes(i), i.w, i.h || T[i.t]!.h, rodape(i)) : '';
/** Junta peças iguais: [peça, quantidade]. */
const juntar = (L: Item[]): [Item, number][] => {
  const u: Record<string, [Item, number]> = {};
  for (const i of L) (u[[i.n, i.w, i.d, i.h, divisorias(i)].join('|')] ??= [i, 0])[1]++;
  return Object.values(u);
};
const medidas = (i: Item) => `${num(i.w)} × ${num(i.d)} × ${num(i.h || T[i.t]!.h)} cm`;
const nomeDoComodo = (i: Item) => planta().comodos.find((c) => c.id === donoDe(i))?.nome ?? '';
/** Peça com o preço de uma. `n` = quantas são iguais. */
const linhaPreco = (i: Item, n: number, id: string, ...detalhes: string[]) =>
  `<div class="li"><span>${n > 1 ? n + '× ' : ''}${esc(i.n)}${detalhes
    .filter(Boolean)
    .map((d) => `<small>${esc(d)}</small>`)
    .join('')}${notaPreco(i)}</span>${campoPreco(i, id)}</div>`;
/** Total da casa e de cada cômodo. */
function orcamento(): string {
  const por = [...planta().comodos.map((c): [string, string] => [c.id, c.nome]), ['', 'Fora dos cômodos'] as const]
    .map(([id, nome]): [string, number] => [nome, total(itens().filter((i) => donoDe(i) === id))])
    .filter(([, v]) => v > 0);
  return (
    `<h3>Orçamento</h3><p class="soma"><b>${reais(total(itens()))}</b></p>` +
    por.map(([nome, v]) => `<div class="li"><span>${esc(nome)}</span><span>${reais(v)}</span></div>`).join('') +
    `<p class="nota">Estimativa de ${DATA_PRECOS}, no meio da faixa popular, sem frete e montagem. Pintura, piso e pontos elétricos ficam fora. Troque o preço pelo que você achar na loja, e ponha 0 no que já tem.</p>`
  );
}
/** Módulo Resumo: listas para a loja e para o eletricista. */
export function painelResumo(): string {
  const m = (f: ModuloPeca) => itens().filter((i) => moduloDe(i.t) === f),
    area = e.G.comodos.reduce((s, c) => s + c.area, 0);
  return (
    titulo('Resumo', 'Tudo o que está no projeto, para levar à loja e ao eletricista.') +
    `<div class="num"><div><b>${dec(area, 1)}</b><span>m² de piso</span></div><div><b>${m('luz').length}</b><span>luminárias</span></div><div><b>${m('eletrica').length}</b><span>pontos elétricos</span></div></div><div class="bt"><button id="rcopia" class="forte">Copiar tudo</button><button id="rcsv">Baixar planilha (CSV)</button></div>` +
    orcamento() +
    `<h3>Áreas</h3>${e.G.comodos.map((c) => `<div class="li"><span>${esc(c.nome)}<small>perímetro ${dec(c.per, 1)} m</small></span><span>${dec(c.area)} m²</span></div>`).join('')}` +
    `<h3>Móveis e eletros</h3>${
      juntar(m('moveis'))
        .map(([i, n], k) => linhaPreco(i, n, `v_m${k}`, medidas(i), divisorias(i)))
        .join('') || '<p class="nota">Nada ainda.</p>'
    }` +
    `<h3>Luminárias</h3>${
      m('luz')
        .map((i, k) =>
          linhaPreco(
            i,
            1,
            `v_l${k}`,
            nomeDoComodo(i),
            i.t === 'track' ? `${num(i.w)} cm, ${i.s} spots` : (i.lm || lmBase(i.t)) + ' lm',
          ),
        )
        .join('') || '<p class="nota">Nada ainda.</p>'
    }` +
    `<h3>Pontos elétricos</h3>${
      Object.entries(
        m('eletrica').reduce<Record<string, Item[]>>((o, i) => {
          (o[i.t] ??= []).push(i);
          return o;
        }, {}),
      )
        .map(
          ([t, L]) =>
            `<div class="li"><span>${T[t]!.n}<small>${L.filter((i) => i.st === 'sugestao').length} em sugestão</small></span><span>${L.length}</span></div>`,
        )
        .join('') || '<p class="nota">Nada ainda.</p>'
    }`
  );
}
const preco = (i: Item) => String(precoAtual(i).v).replace('.', ',');
/** Tabela completa do projeto, com cabeçalho. */
export const linhas = (): string[][] => [
  [
    'Tipo',
    'Cômodo',
    'Nome',
    'Largura cm',
    'Profundidade cm',
    'Altura cm',
    'Altura do piso cm',
    'Detalhe',
    'Preço R$',
    'Preço',
  ],
  ...e.G.comodos.map((c) => ['Área', c.nome, c.nome, '', '', '', '', dec(c.area) + ' m²', '', '']),
  ...itens().map((i) => {
    const q = T[i.t]!,
      z = base(i, itens(), planta().fixos),
      c = casa().circuitos.find((c) => c.id === i.ci);
    return [
      { moveis: 'Móvel', luz: 'Luminária', eletrica: 'Elétrica' }[q.mod as 'moveis' | 'luz' | 'eletrica'],
      e.G.comodo(i.x, i.y)?.nome || '',
      i.n,
      num(i.w),
      num(i.d),
      num(i.h || q.h),
      num(z),
      q.mod === 'luz'
        ? `${i.lm || lmBase(i.t)} lm, ${i.k || 2700} K, ${i.pw || wattsBase(i.t)} W`
        : q.mod === 'eletrica'
          ? [q.n, i.va ? i.va + ' VA' : '', c?.n, i.st && ESTADOS[i.st]].filter(Boolean).join(', ')
          : divisorias(i),
      ...(temPreco(i) ? [preco(i), precoAtual(i).anotado ? 'seu' : 'estimado'] : ['', '']),
    ];
  }),
];

/** Planilha com ponto e vírgula, como o Excel em português espera. */
export const csv = (): string =>
  '\ufeff' +
  linhas()
    .map((l) =>
      l
        .map((c) => {
          const v = /^[=+@-]/.test(c) ? "'" + c : c; // texto que a planilha leria como fórmula
          return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        })
        .join(';'),
    )
    .join('\r\n');
