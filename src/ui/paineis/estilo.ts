import { aplicar, excluir, focar, renomear } from '../../acoes/decoracoes';
import { colecao, decoracaoDo, e, minhasDo, prontasDo } from '../../estado/loja';
import { total } from '../../acoes/precos';
import type { ComodoG } from '../../geometria';
import { tomadasDe } from '../../eletrica';
import { tomadasFaltando } from '../rotulos';
import { esc, reais } from '../../modelo/texto';
import type { DecoracaoComodo, Pronta } from '../../modelo/tipos';
import { confirmar } from '../dom';
import { miniaturaComodo } from '../miniaturas';
import { botaoCopiar } from '../trava';
import { titulo } from './partes';

const lista = () =>
  titulo('Decoração', 'Cada cômodo tem a sua. Escolha um cômodo aqui ou clique nele na vista.') +
  e.G.comodos
    .map((c) => {
      const { d, minha } = decoracaoDo(c.id);
      return `<button class="comodo" data-foco="${esc(c.id)}">${miniaturaComodo(c.id, d)}<span>${esc(c.nome)}<small>${esc(d.nome)}${minha ? ', sua' : ''}</small></span></button>`;
    })
    .join('') +
  (e.G.comodos.length ? '' : '<p class="nota">Esta planta ainda não tem cômodos.</p>');

const cartao = (c: ComodoG, id: string, d: DecoracaoComodo, minha: boolean, atual: boolean) =>
  `<button class="deco" data-deco="${esc(id)}" aria-pressed="${atual}">${miniaturaComodo(c.id, d)}<b>${esc(d.nome)}${minha ? '<i>sua</i>' : ''}<small>${[d.itens.length ? reais(total(d.itens)) : '', tomadasFaltando(tomadasDe(c, d.itens).faltam)].filter(Boolean).join(', ')}</small></b></button>`;

function doComodo(c: ComodoG): string {
  const { id, d, minha } = decoracaoDo(c.id);
  const minhas = minhasDo(c.id);
  const atual = minha
    ? `<label>Nome<input id="dn_nome" maxlength="60" value="${esc(d.nome)}"></label><p class="nota">Esta é sua: mude em Móveis, Pintura, Iluminação e Elétrica.</p><div class="bt">${botaoCopiar(c.id, 'Duplicar')}<button data-excluir="${esc(id)}" class="risco">Excluir</button></div>`
    : `<p class="nota"><b>${esc(d.nome)}.</b> ${esc(d.nota ?? '')} É pronta e não muda: Editar cria uma cópia sua.</p><div class="bt">${botaoCopiar(c.id, 'Editar')}</div>`;
  const cartoes = (L: [string, DecoracaoComodo][], meu: boolean) =>
    `<div class="decos">${L.map(([k, q]) => cartao(c, k, q, meu, k === id)).join('')}</div>`;
  const { estilos } = colecao();
  const prontas = (f: (p: Pronta) => boolean) =>
    cartoes(
      prontasDo(c.id)
        .filter(f)
        .map((p) => [p.id, p]),
      false,
    );
  return (
    `<button class="volta" data-foco="">‹ Casa toda</button>` +
    `<div class="atual">${titulo(esc(c.nome))}${atual}</div>` +
    (minhas.length ? `<h3>Suas</h3>${cartoes(minhas, true)}` : '') +
    `<h3>Estilos</h3>${prontas((p) => p.estilo in estilos && p.itens.length > 0)}` +
    `<h3>Arrumações deste cômodo</h3>${prontas((p) => !(p.estilo in estilos) || !p.itens.length)}`
  );
}
/** Módulo Decoração: escolhe o que vai em cada cômodo. */
export function painelEstilo(): string {
  const c = e.G.comodos.find((q) => q.id === e.foco);
  return c ? doComodo(c) : lista();
}
export function cliqueEstilo(b: HTMLElement): boolean {
  const { foco, deco, excluir: fora } = b.dataset;
  if (foco != null) focar(foco);
  else if (deco) aplicar(e.foco, deco);
  else if (fora) {
    if (confirmar(b, 'Clique de novo para excluir')) excluir(fora);
  } else return false;
  return true;
}
export function digitarEstilo(t: HTMLInputElement): boolean {
  if (t.id !== 'dn_nome') return false;
  renomear(decoracaoDo(e.foco).id, t.value);
  return true;
}
