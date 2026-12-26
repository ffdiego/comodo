import { ehRobo, roboDe, type Robo } from '../catalogo';
import { limpar, type Limpeza } from '../geometria';
import type { Item } from '../modelo/tipos';
import { acharItem, e, itens } from './loja';

let chave = '';
let G = e.G;
let feitas = new Map<string, Limpeza>();
/** Limpeza da casa montada por um robô que sai da base i. Só refaz a conta quando algo muda de lugar. */
export function limpeza(i: Item, robo: Robo = roboDe(i.rob)): Limpeza {
  const agora = i.id + JSON.stringify(itens().map((q) => [q.t, q.x, q.y, q.r, q.w, q.d, q.h, q.z]));
  if (agora !== chave || G !== e.G) {
    chave = agora;
    G = e.G;
    feitas = new Map();
  }
  const pronta = feitas.get(robo.id) ?? limpar(e.G, itens(), i, robo);
  feitas.set(robo.id, pronta);
  return pronta;
}
/** O caminho aparece na planta enquanto a base está selecionada. */
export function roboEscolhido(): Limpeza | null {
  const i = acharItem(e.sel);
  return i && ehRobo(i) ? limpeza(i) : null;
}
