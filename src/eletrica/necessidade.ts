import { T } from '../catalogo';
import type { ComodoG } from '../geometria';
import type { Item } from '../modelo/tipos';
import { costas } from './regras';

/** Aparelhos a até esta distância uns dos outros dividem um ponto, com tomada dupla ou régua, em cm. */
const ALCANCE = 120;
/** O que um ponto de 10 A em 127 V aguenta, em VA. */
const LIMITE = 1270;

/** Lugar que precisa de tomada e o que liga nela. */
export interface PontoPedido {
  itens: Item[];
  /** ampères da tomada */
  a: number;
  /** aparelho forte, que não divide a tomada com outro */
  so: boolean;
}
export interface Tomadas {
  /** onde a decoração precisa de tomada */
  pontos: PontoPedido[];
  precisa: number;
  /** quantas a obra entrega. Sem isso, a planta não informa */
  tem?: number;
  /** quantas faltam, no melhor caso: a posição das que a obra entrega não é conhecida */
  faltam?: number;
}

/**
 * Tomadas que os aparelhos de um cômodo pedem, comparadas com as que a planta traz.
 * Não olha os pontos elétricos desenhados, que são sugestão. O ar-condicionado fica fora: tem ponto próprio.
 */
export function tomadasDe(c: ComodoG, itens: Item[]): Tomadas {
  const aparelhos = itens
    .filter((i) => T[i.t]?.tom && i.t !== 'ar')
    .map((i) => ({ i, q: T[i.t]!.tom!, p: costas(i) }))
    .sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  const grupos: { L: typeof aparelhos; so: boolean }[] = [];
  for (const x of aparelhos) {
    const so = !!x.q.ex || x.q.a > 10 || (x.q.va >= 500 && x.q.z >= 110); // o último caso é geladeira e lavadora
    const cabe = (g: (typeof grupos)[number]) =>
      !g.so &&
      g.L.every((y) => Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1]) <= ALCANCE) &&
      g.L.reduce((s, y) => s + y.q.va, x.q.va) <= LIMITE;
    const g = so ? undefined : grupos.find(cabe);
    if (g) g.L.push(x);
    else grupos.push({ L: [x], so });
  }
  const pontos = grupos.map(({ L, so }) => ({ itens: L.map((x) => x.i), a: Math.max(...L.map((x) => x.q.a)), so }));
  const precisa = pontos.length;
  return c.tomadas == null
    ? { pontos, precisa }
    : { pontos, precisa, tem: c.tomadas, faltam: Math.max(0, precisa - c.tomadas) };
}
