import { chavePreco, estimar, somar } from '../catalogo';
import { anotar, marcar } from '../estado/gravacao';
import { atualizar, e } from '../estado/loja';
import type { Item } from '../modelo/tipos';

/** Anota o preço de uma peça no lugar do estimado. null volta ao estimado. */
export function anotarPreco(chave: string, v: number | null): void {
  if (v == null) delete e.dados.precos[chave];
  else e.dados.precos[chave] = { v };
  marcar('precos', chave);
  anotar();
  atualizar();
}
/** Preço que vale para a peça agora. */
export function precoAtual(i: Item) {
  const chave = chavePreco(i);
  const estimado = estimar(i);
  const anotado = e.dados.precos[chave]?.v;
  return { chave, estimado, v: anotado ?? estimado.v, anotado: anotado != null };
}
export const total = (L: Item[]): number => somar(L, e.dados.precos);
