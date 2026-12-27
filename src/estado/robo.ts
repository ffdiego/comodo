import { criar } from '../acoes/criar';
import { ehRobo, roboDe, type Robo } from '../catalogo';
import { limpar, lugarDaBase, type Limpeza } from '../geometria';
import type { Item } from '../modelo/tipos';
import { acharItem, e, itens } from './loja';

let chave = '';
let G = e.G;
let feitas = new Map<string, Limpeza>();
let sugerida: Item | null | undefined;
/** Esquece as contas quando algo muda de lugar. */
function conferir(): void {
  const agora = JSON.stringify(itens().map((q) => [q.t, q.x, q.y, q.r, q.w, q.d, q.h, q.z]));
  if (agora === chave && G === e.G) return;
  chave = agora;
  G = e.G;
  feitas = new Map();
  sugerida = undefined;
}
/** Limpeza da casa montada por um robô que sai da base i. */
export function limpeza(i: Item, robo: Robo = roboDaBase(i)): Limpeza {
  conferir();
  const k = i.id + robo.id;
  const pronta = feitas.get(k) ?? limpar(e.G, itens().includes(i) ? itens() : [...itens(), i], i, robo);
  feitas.set(k, pronta);
  return pronta;
}
export const naCasa = (i: Item): boolean => itens().includes(i);
export const roboDaBase = (i: Item): Robo => roboDe(naCasa(i) ? i.rob : e.robo);
/** A base que está na decoração ou, sem nenhuma, uma no melhor lugar que há. */
export function baseDaCasa(): Item | null {
  const i = itens().find(ehRobo);
  if (i) return i;
  conferir();
  return (sugerida ??= sugerida === null ? null : lugarDaBase(e.G, itens(), criar('robo'), roboDe('')));
}
/** Base sugerida que aparece nas vistas sem estar na decoração. */
export function baseSugerida(): Item[] {
  const i = e.modo === 'robo' ? baseDaCasa() : null;
  return i && !naCasa(i) ? [i] : [];
}
/** O caminho aparece no módulo Robô e enquanto a base está selecionada. */
export function roboEscolhido(): Limpeza | null {
  const sel = acharItem(e.sel);
  const i = sel && ehRobo(sel) ? sel : e.modo === 'robo' ? baseDaCasa() : null;
  return i && limpeza(i);
}
