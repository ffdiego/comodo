import { T, divisoes, ehArmario, lmBase, moduloDe, rodape, wattsBase, type ModuloPeca } from '../../catalogo';
import { e, itens, planta, versao } from '../../estado/loja';
import { base } from '../../geometria';
import { descreverArmario } from '../../modelo/marcenaria';
import { dec, esc, num } from '../../modelo/texto';
import type { Item } from '../../modelo/tipos';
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
/** Módulo Resumo: listas para a loja e para o eletricista. */
export function painelResumo(): string {
  const m = (f: ModuloPeca) => itens().filter((i) => moduloDe(i.t) === f),
    area = e.G.comodos.reduce((s, c) => s + c.area, 0);
  return (
    titulo('Resumo', 'Tudo o que está no projeto, para levar à loja e ao eletricista.') +
    `<div class="num"><div><b>${dec(area, 1)}</b><span>m² de piso</span></div><div><b>${m('luz').length}</b><span>luminárias</span></div><div><b>${m('eletrica').length}</b><span>pontos elétricos</span></div></div><div class="bt"><button id="rcopia" class="forte">Copiar tudo</button><button id="rcsv">Baixar planilha (CSV)</button></div>` +
    `<h3>Áreas</h3>${e.G.comodos.map((c) => `<div class="li"><span>${esc(c.nome)}<small>perímetro ${dec(c.per, 1)} m</small></span><span>${dec(c.area)} m²</span></div>`).join('')}` +
    `<h3>Móveis e eletros</h3>${
      juntar(m('moveis'))
        .map(
          ([i, n]) =>
            `<div class="li"><span>${n > 1 ? n + '× ' : ''}${esc(i.n)}${ehArmario(i) ? `<small>${esc(divisorias(i))}</small>` : ''}</span><span class="nota">${num(i.w)} × ${num(i.d)} × ${num(i.h || T[i.t]!.h)}</span></div>`,
        )
        .join('') || '<p class="nota">Nada ainda.</p>'
    }` +
    `<h3>Luminárias</h3>${
      m('luz')
        .map(
          (i) =>
            `<div class="li"><span>${esc(i.n)}<small>${esc(e.G.comodo(i.x, i.y)?.nome || '')}</small></span><span class="nota">${i.t === 'track' ? `${num(i.w)} cm, ${i.s} spots` : (i.lm || lmBase(i.t)) + ' lm'}</span></div>`,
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
/** Tabela completa do projeto, com cabeçalho. */
export const linhas = (): string[][] => [
  ['Tipo', 'Cômodo', 'Nome', 'Largura cm', 'Profundidade cm', 'Altura cm', 'Altura do piso cm', 'Detalhe'],
  ...e.G.comodos.map((c) => ['Área', c.nome, c.nome, '', '', '', '', dec(c.area) + ' m²']),
  ...itens().map((i) => {
    const q = T[i.t]!,
      z = base(i, itens(), planta().fixos),
      c = versao().circuitos.find((c) => c.id === i.ci);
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
