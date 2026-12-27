import { BRANCA, tintaDaFace } from '../catalogo';
import { comodoDaPeca, faces, type Geometria } from '../geometria';
import { copia } from './texto';
import type { Casa, Pronta, Decoracao, DecoracaoComodo, Item, Piso } from './tipos';

/** Nome completo: o da decoração e o do layout, se ela tiver mais de um. */
export const nomeDe = (d: DecoracaoComodo & Pick<Partial<Pronta>, 'layout'>): string =>
  d.layout ? `${d.nome}: ${d.layout}` : d.nome;

/** O que uma decoração põe em um cômodo, sem nome. */
export type Parte = Pick<DecoracaoComodo, 'piso' | 'acab' | 'itens'>;

/** Cômodo de uma peça. O interruptor é do cômodo que ele acende, mesmo quando fica do outro lado da porta. */
function lugar(G: Geometria, i: Item, luzes: Map<string, string>): string {
  const comanda = new Set((i.cmd ?? []).map((k) => luzes.get(k)).filter((k) => k != null));
  return comanda.size === 1 ? [...comanda][0]! : (comodoDaPeca(G, i)?.id ?? '');
}
/** Divide uma decoração da casa toda em uma parte por cômodo. '' guarda o que está fora dos cômodos. */
export function repartir(G: Geometria, d: Decoracao): Record<string, Parte> {
  const partes: Record<string, Parte> = {};
  const parte = (c: string) =>
    (partes[c] ??= { piso: typeof d.piso === 'string' ? d.piso : (d.piso[c] ?? 'c'), acab: {}, itens: [] });
  for (const c of G.casa) parte(c.id);
  for (const f of faces(G)) {
    const v = tintaDaFace(d.acab, f.dono, f.comodo);
    if (v && f.comodo) parte(f.comodo).acab[`${f.dono}@${f.comodo}`] = v;
  }
  const luzes = new Map(d.itens.map((i) => [i.id, comodoDaPeca(G, i)?.id ?? '']));
  for (const i of d.itens) parte(lugar(G, i, luzes)).itens.push(copia(i));
  return partes;
}

/** Junta as partes em uma casa só, e diz de que cômodo é cada peça. */
export function juntar(partes: Record<string, Parte>): { casa: Omit<Casa, 'circuitos'>; dono: Map<string, string> } {
  const piso: Record<string, Piso> = {};
  const acab: Record<string, string> = {};
  const itens: Item[] = [];
  const dono = new Map<string, string>();
  for (const [c, p] of Object.entries(partes)) {
    piso[c] = p.piso;
    Object.assign(acab, p.acab);
    for (const i of p.itens) {
      const n = copia(i);
      while (dono.has(n.id)) n.id += '_'; // a mesma peça copiada para dois cômodos
      dono.set(n.id, c);
      itens.push(n);
    }
  }
  return { casa: { piso, acab, itens }, dono };
}
/** A parte de um cômodo dentro da casa montada. */
export const separar = (casa: Casa, dono: Map<string, string>, c: string): Parte => ({
  piso: casa.piso[c] ?? 'c',
  acab: Object.fromEntries(Object.entries(casa.acab).filter(([k, v]) => k.endsWith(`@${c}`) && v !== BRANCA)),
  itens: casa.itens.filter((i) => (dono.get(i.id) ?? '') === c),
});

const emOrdem = (o: object) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
/** Texto que só muda quando a decoração muda. Luz acesa ou apagada é teste, não mudança. */
export const assinatura = (p: Parte, comIds = true): string => {
  const fora = comIds ? ['off', 'br'] : ['off', 'br', 'id', 'cmd'];
  const itens = p.itens.map((i) => JSON.stringify(emOrdem(i).filter(([k, v]) => !fora.includes(k) && v != null)));
  return JSON.stringify([p.piso, emOrdem(p.acab), comIds ? itens : itens.sort()]);
};
