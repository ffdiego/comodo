import type { Geometria } from '../geometria';
import { assinatura, repartir, type Parte } from './comodos';
import type { Minha, Montagem, Pronta, Versao } from './tipos';

/** Nos estilos antigos a sapateira da entrada abria para a parede. Isso foi corrigido, e não é mudança da pessoa. */
const comSapateiraVirada = (p: Parte): Parte => ({
  ...p,
  itens: p.itens.map((i) => (i.t === 'shoe' ? { ...i, r: (i.r + 180) % 360 } : i)),
});
/**
 * Passa as versões antigas, da casa toda, para decorações por cômodo. O que for igual a uma decoração pronta vira só
 * a escolha dela. A versão `aberta`, ou a primeira de cada planta, é a que fica montada.
 */
export function migrar(
  versoes: [string, Versao][],
  aberta: string,
  casa: (planta: string) => { G: Geometria; prontas: Pronta[] },
): { montagens: Record<string, Montagem>; decoracoes: Record<string, Minha> } {
  const montagens: Record<string, Montagem> = {};
  const decoracoes: Record<string, Minha> = {};
  const ordem = [...versoes].sort((a, b) => +(b[0] === aberta) - +(a[0] === aberta) || a[1].ord - b[1].ord);
  for (const [id, v] of ordem) {
    const { G, prontas } = casa(v.planta);
    const comodos: Record<string, string> = {};
    for (const [comodo, parte] of Object.entries(repartir(G, v))) {
      const iguais = [parte, comSapateiraVirada(parte)].map((q) => assinatura(q, false));
      const igual = prontas.find((p) => p.comodo === comodo && iguais.includes(assinatura(p, false)));
      comodos[comodo] = igual?.id ?? `${id}-${comodo || 'fora'}`;
      if (!igual && (comodo || parte.itens.length))
        decoracoes[comodos[comodo]] = { nome: v.nome, planta: v.planta, comodo, ord: v.ord, ...parte };
    }
    montagens[v.planta] ??= { comodos, circuitos: v.circuitos };
  }
  return { montagens, decoracoes };
}
