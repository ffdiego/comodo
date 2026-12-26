import { anotarPreco, precoAtual } from '../acoes/precos';
import { e } from '../estado/loja';
import { esc, reais, valor } from '../modelo/texto';
import type { Item } from '../modelo/tipos';
import { alvo } from './dom';

/** Preço que a pessoa pode trocar, com a setinha que volta ao estimado. Vale também em decoração pronta. */
export function campoPreco(i: Item, id: string): string {
  const { chave, estimado, v, anotado } = precoAtual(i);
  if (!e.edita) return `<span class="preco${anotado ? ' meu' : ''}">${reais(v)}</span>`;
  const volta = `Voltar ao preço estimado, ${reais(estimado.v)}`;
  return (
    `<span class="preco${anotado ? ' meu' : ''}"><button data-volta="${esc(chave)}" ${anotado ? '' : 'hidden'} title="${esc(volta)}" aria-label="${esc(volta)}">↺</button>` +
    `<i>R$</i><input id="${id}" data-preco="${esc(chave)}" inputmode="decimal" autocomplete="off" aria-label="Preço de ${esc(i.n)}, em reais" value="${valor(v)}"></span>`
  );
}
/** O que está na conta, e se o preço é só um palpite. */
export function notaPreco(i: Item): string {
  const { estimado, anotado } = precoAtual(i);
  const partes = [estimado.o, anotado ? `estimado ${reais(estimado.v)}` : estimado.visto ? '' : 'palpite'];
  const s = partes.filter(Boolean).join(', ');
  return s && `<small>${esc(s)}</small>`;
}
/** Lê "1.299,90", "1299.90" ou "R$ 1.300". null quando não é um preço. */
export function lerPreco(s: string): number | null {
  let t = s.replace(/[R$\s]/gi, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d*)?$/.test(t)) return null;
  const v = Math.round(parseFloat(t) * 100) / 100;
  return v <= 1_000_000 ? v : null;
}
/** Liga os campos de preço de um painel. */
export function ligarPrecos(painel: HTMLElement): void {
  // sem isto, o clique na setinha tiraria o foco do campo, e a tela seria refeita antes de o clique terminar
  painel.addEventListener('mousedown', (ev) => alvo(ev, '[data-volta]') && ev.preventDefault());
  painel.addEventListener('click', (ev) => {
    const chave = alvo(ev, '[data-volta]')?.dataset.volta;
    if (!chave) return;
    (document.activeElement as HTMLElement | null)?.blur();
    anotarPreco(chave, null);
  });
  painel.addEventListener('change', (ev) => {
    const c = ev.target as HTMLInputElement;
    const chave = c.dataset.preco;
    if (!chave) return;
    const vazio = !c.value.trim();
    const v = lerPreco(c.value);
    if (v == null && !vazio) return void (c.value = c.defaultValue);
    c.blur(); // o painel não se refaz com o cursor em um campo dele
    anotarPreco(chave, v);
  });
  painel.addEventListener('focusin', (ev) => {
    const c = ev.target as HTMLInputElement;
    if (c.dataset.preco) c.select();
  });
}
