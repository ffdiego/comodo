import { T, ehTomada, moduloDe, wattsBase } from '../../catalogo';
import { doComodo, minimo } from '../../eletrica';
import { e, casa, itens, mexivel } from '../../estado/loja';
import { dec, esc } from '../../modelo/texto';
import type { Circuito } from '../../modelo/tipos';
import { grade, soVer, titulo, travaDoFoco } from './partes';

/** Soma prevista de um circuito, em VA. */
const carga = (c: Circuito) =>
  itens()
    .filter((i) => moduloDe(i.t) === 'eletrica' && i.ci === c.id)
    .reduce((s, i) => s + (i.va || 0), 0) +
  (c.id === 'c1'
    ? itens()
        .filter((i) => moduloDe(i.t) === 'luz' && !['lamp', 'stand'].includes(i.t))
        .reduce((s, i) => s + (i.pw || wattsBase(i.t)), 0)
    : 0);
/** Módulo Elétrica: pontos por cômodo, circuitos e catálogo. */
export function painelEletrica(): string {
  const E = itens().filter((i) => moduloDe(i.t) === 'eletrica'),
    sg = E.filter((i) => i.st === 'sugestao' && mexivel(i)).length;
  return (
    titulo(
      'Elétrica',
      'O que está em laranja é sugestão automática, não a instalação real. Quando tiver a planta elétrica da construtora ou as chaves, mude o estado de cada ponto.',
    ) +
    (e.edita ? travaDoFoco() : soVer) +
    `<div class="leg"><span><i style="background:#c2410c"></i>sugestão</span><span><i style="background:#2447c6"></i>decidida</span><span><i style="background:#0f8a4c"></i>já existe</span></div><p class="nota" style="margin-top:6px">Triângulo vazio é tomada baixa, meio cheio é média, cheio é alta. A linha tracejada liga o interruptor à luz.</p>` +
    `<div class="bt ed"><button id="esug" class="forte">Sugerir o que falta</button>${sg ? `<button id="elimpa">Tirar ${sg} ${sg > 1 ? 'sugestões' : 'sugestão'}</button>` : ''}</div>` +
    `<h3>Tomadas por cômodo</h3>${e.G.comodos
      .map((c) => {
        const n = doComodo(e.G, itens(), c).filter(ehTomada).length,
          [m, r] = minimo(c);
        return `<div class="li"><span>${esc(c.nome)}<small>${r}</small></span><span class="${n >= m ? 'bom' : 'mau'}">${n} de ${m}</span></div>`;
      })
      .join('')}<p class="nota" style="margin-top:8px">Mínimo da NBR 5410. Tomada dupla conta como um ponto.</p>` +
    `<h3>Circuitos</h3>${
      casa()
        .circuitos.map((c) => {
          const va = carga(c),
            n = E.filter((i) => i.ci === c.id).length;
          return `<div class="ci"><input id="cn_${esc(c.id)}" data-cn="${esc(c.id)}" value="${esc(c.n)}" maxlength="40" aria-label="Nome do circuito" ${e.edita ? '' : 'disabled'}><select id="cv_${esc(c.id)}" data-cv="${esc(c.id)}" aria-label="Tensão" ${e.edita ? '' : 'disabled'}>${[127, 220].map((v) => `<option value="${v}" ${v === c.v ? 'selected' : ''}>${v} V</option>`).join('')}</select><span>${dec(va / c.v, 1)} A</span><small>${n} ${n === 1 ? 'ponto' : 'pontos'}, ${va.toLocaleString('pt-BR')} VA${!n && e.edita ? ` <button data-cx="${esc(c.id)}">Remover</button>` : ''}</small></div>`;
        })
        .join('') || '<p class="nota">Nenhum circuito ainda.</p>'
    }<div class="bt ed"><button id="cnovo">Novo circuito</button></div><p class="nota">Tensões e potências são suposições. A soma considera tudo ligado ao mesmo tempo. Disjuntor e fio são com o eletricista.</p>` +
    (e.edita
      ? ['Tomadas', 'Interruptores', 'Outros pontos']
          .map((c) => `<h3>${c}</h3>${grade((k) => T[k]!.mod === 'eletrica' && T[k]!.cl === c)}`)
          .join('')
      : '')
  );
}
