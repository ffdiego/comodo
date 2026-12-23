// Mínimos da NBR 5410 (item 9.5.2.2.1), conferidos em resumos públicos, não no texto da norma.
import { T, ehTomada } from '../catalogo';
import { RAD, type ComodoG, type Geometria } from '../geometria';
import type { Aviso, Circuito, Item, Peca, Ponto } from '../modelo/tipos';

const teto = (v: number) => Math.ceil(v - 0.02);
/** Quantidade mínima de tomadas do cômodo e a regra que vale. */
export const minimo = (c: ComodoG): [number, string] => {
  switch (c.tipo) {
    case 'banheiro':
      return [1, 'pelo menos 1, junto ao lavatório'];
    case 'cozinha':
    case 'servico':
      return [Math.max(1, teto(c.per / 3.5)), '1 a cada 3,5 m de perímetro, com 2 sobre a bancada da pia'];
    case 'varanda':
      return [1, 'pelo menos 1'];
    case 'sala':
    case 'quarto':
    case 'escritorio':
      return [Math.max(1, teto(c.per / 5)), '1 a cada 5 m de perímetro'];
    default:
      return c.area > 6
        ? [Math.max(1, teto(c.per / 5)), '1 a cada 5 m de perímetro']
        : [1, c.area <= 2.25 ? 'pelo menos 1, que pode ficar até 80 cm fora da porta' : 'pelo menos 1'];
  }
};
export const doComodo = (G: Geometria, itens: Item[], c: ComodoG) =>
  itens.filter((i) => G.comodo(i.x, i.y)?.id === c.id);
/** ponto do meio da parte de trás da peça */
export const costas = (i: Peca): Ponto => [
  i.x + (Math.sin(i.r * RAD) * i.d) / 2,
  i.y - (Math.cos(i.r * RAD) * i.d) / 2,
];

// o que ainda pede atenção
/** Tomadas que faltam, perto demais do box ou em circuito errado. */
export function conferirEletrica(G: Geometria, itens: Item[], circuitos: Circuito[]): Aviso[] {
  const o: Aviso[] = [],
    tom = itens.filter(ehTomada),
    box = G.P.fixos.filter((f) => f.t === 'fxbox');
  for (const m of itens) {
    const q = T[m.t]?.tom;
    if (!q) continue;
    const c = G.comodo(m.x, m.y),
      [x, y] = costas(m),
      r = Math.max(110, m.w / 2 + 60);
    const perto = [...tom, ...itens.filter((i) => i.t === 'par')].filter(
      (i) => G.comodo(i.x, i.y)?.id === c?.id && Math.hypot(i.x - x, i.y - y) < r,
    );
    if (!perto.length) o.push([m.id, m.n + ' está sem tomada por perto']);
    else if (q.a > 10 && !perto.some((i) => (T[i.t]?.a || 0) >= 20)) o.push([m.id, m.n + ' pede tomada de 20 A']);
  }
  for (const i of tom)
    if (
      box.some(
        (b) =>
          Math.hypot(Math.max(0, Math.abs(i.x - b.x) - b.w / 2), Math.max(0, Math.abs(i.y - b.y) - b.d / 2)) < 59 &&
          G.comodo(b.x, b.y)?.id === G.comodo(i.x, i.y)?.id,
      )
    )
      o.push([i.id, i.n + ' está a menos de 60 cm do box']);
  const ele = itens.filter((i) => T[i.t]?.mod === 'eletrica');
  for (const c of circuitos) {
    const P = ele.filter((i) => i.ci === c.id),
      forte = P.find((i) => (i.va || 0) / (c.v || 127) > 10);
    if (forte && P.length > 1) o.push([forte.id, `${forte.n} passa de 10 A e pede circuito só dele`]);
  }
  for (const i of ele) if (!i.ci && (i.va || 0) > 0) o.push([i.id, i.n + ' está sem circuito']);
  return o;
}
