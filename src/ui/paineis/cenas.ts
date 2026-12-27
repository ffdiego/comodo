import { moduloDe } from '../../catalogo';
import { atualizar, decoracaoDo, donoDe, e, itens } from '../../estado/loja';
import { esc } from '../../modelo/texto';
import type { CenaLuz } from '../../modelo/tipos';

const luzesDo = (comodo: string) => itens().filter((i) => moduloDe(i.t) === 'luz' && donoDe(i) === comodo);
const acesa = (v: number | number[] | undefined) => (Array.isArray(v) ? v.some((q) => q > 0) : !!v);
/** As luzes do cômodo estão como nesta cena? Sem cena, a pergunta é se está tudo aceso. */
const valendo = (comodo: string, c?: CenaLuz): boolean =>
  luzesDo(comodo).every((i) =>
    c
      ? !!i.off !== acesa(c.luz[i.id]) && (i.off || JSON.stringify(i.br) === JSON.stringify(c.luz[i.id]))
      : !i.off && i.br == null,
  );

/** Botões das cenas de luz de um cômodo, ou nada se a decoração dele não tem cenas. */
export function cenasDo(comodo: string, comTitulo = false): string {
  const L = decoracaoDo(comodo).d.cenas ?? [];
  if (!L.length || !luzesDo(comodo).length) return '';
  const botao = (n: string, qual: string, c?: CenaLuz) =>
    `<button data-cenade="${esc(comodo)}" data-qual="${qual}" aria-pressed="${valendo(comodo, c)}">${esc(n)}</button>`;
  return (
    (comTitulo ? '<h3>Cenas de luz</h3>' : '') +
    `<div class="chips">${botao('Tudo aceso', '')}${L.map((c, k) => botao(c.n, String(k), c)).join('')}</div>` +
    (comTitulo ? '<p class="nota">Precisam de uma lâmpada inteligente em cada spot.</p>' : '')
  );
}
/** Põe as luzes do cômodo como na cena. É só para ver, como acender e apagar: não muda a decoração. */
export function aplicarCena(comodo: string, qual: string): void {
  const c = qual ? decoracaoDo(comodo).d.cenas?.[+qual] : undefined;
  for (const i of luzesDo(comodo)) {
    const v = c?.luz[i.id];
    i.off = !!c && !acesa(v);
    if (v == null || i.off) delete i.br;
    else i.br = v;
  }
  // de dia a diferença não aparece
  e.noite = true;
  e.sol = false;
  atualizar();
}
