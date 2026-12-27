import { lerPlanta } from './modelo/arquivo';
import type { Item, Planta } from './modelo/tipos';

// Todo arquivo .planta.json da pasta plantas/ entra na biblioteca do aplicativo.
const textos = import.meta.glob<string>('../plantas/*.planta.json', { query: '?raw', import: 'default', eager: true });

export const PLANTAS_INCLUIDAS: Record<string, string> = Object.fromEntries(
  Object.entries(textos).map(([caminho, t]) => [caminho.split('/').pop()!.replace('.planta.json', ''), t]),
);
export const PLANTA_INICIAL = 'apartamento-com-sacada';

export function plantaIncluida(id: string): Planta {
  const r = lerPlanta(PLANTAS_INCLUIDAS[id] ?? '');
  if (!r.ok) throw Error(`plantas/${id}.planta.json: ${r.erros.join(' ')}`);
  return r.planta;
}
// O escritório já se chamou "Quarto 2", e o que foi salvo naquela época guarda o nome antigo.
const nomeAntigo = (n: string) => n.replace('Escritório', 'Quarto 2').replace('escritório', 'quarto 2');
/** Passa para o nome de hoje o que ainda tem o nome antigo do aplicativo. Nome trocado pela pessoa fica como está. */
function atualizarNomes(p: Planta, base: Planta): void {
  for (const lista of ['comodos', 'paredes', 'aberturas'] as const)
    for (const o of p[lista]) {
      const hoje = base[lista].find((q) => q.id === o.id)?.nome;
      if (hoje && o.nome !== hoje && o.nome === nomeAntigo(hoje)) o.nome = hoje;
    }
  if (p.decoracaoPadrao) atualizarInterruptores(p, p.decoracaoPadrao.itens);
}
/** O interruptor leva o nome do cômodo. Acerta o das decorações salvas antes de o "Quarto 2" virar "Escritório". */
export function atualizarInterruptores(p: Planta | undefined, itens: Item[]): void {
  if (!p?.colecao || !(p.colecao in PLANTAS_INCLUIDAS) || !p.comodos.some((c) => c.nome === 'Escritório')) return;
  for (const i of itens) if (i.n === 'Interruptor: Quarto 2') i.n = 'Interruptor: Escritório';
}
/** Completa uma cópia antiga de planta do aplicativo com o que ela ganhou depois: norte, vizinhos, construção, onde vai ar, tomadas e nomes. */
export function completar(p: Planta): Planta {
  if (!p.colecao || !(p.colecao in PLANTAS_INCLUIDAS)) return p;
  const base = plantaIncluida(p.colecao);
  p.norte ??= base.norte;
  p.vizinhos ??= base.vizinhos;
  if (base.construcao) p.construcao = { ...base.construcao, ...p.construcao };
  for (const w of p.paredes) {
    const b = base.paredes.find((q) => q.id === w.id);
    if (b?.divisa && !w.divisa && (['x1', 'y1', 'x2', 'y2'] as const).every((k) => b[k] === w[k])) w.divisa = b.divisa;
  }
  for (const c of p.comodos) {
    const { ar, tomadas } = base.comodos.find((q) => q.id === c.id) ?? {};
    if (ar != null) c.ar ??= ar;
    if (tomadas != null) c.tomadas ??= tomadas;
  }
  atualizarNomes(p, base);
  return p;
}
/** Plantas do aplicativo que ainda não estão entre as da pessoa: [id, planta]. A cópia de uma delas também conta. */
export function plantasQueFaltam(tem: Record<string, Planta>): [string, Planta][] {
  const usadas = new Set(Object.entries(tem).flatMap(([id, p]) => [id, p.colecao ?? id]));
  return Object.keys(PLANTAS_INCLUIDAS)
    .filter((id) => !usadas.has(id))
    .map((id) => [id, plantaIncluida(id)]);
}
