import { lerPlanta } from './modelo/arquivo';
import type { Planta } from './modelo/tipos';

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
/** Completa uma cópia antiga de planta do aplicativo com o que ela ganhou depois: norte, vizinhos, construção e onde vai ar. */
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
    const ar = base.comodos.find((q) => q.id === c.id)?.ar;
    if (ar != null) c.ar ??= ar;
  }
  return p;
}
/** Plantas do aplicativo que ainda não estão entre as da pessoa: [id, planta]. A cópia de uma delas também conta. */
export function plantasQueFaltam(tem: Record<string, Planta>): [string, Planta][] {
  const usadas = new Set(Object.entries(tem).flatMap(([id, p]) => [id, p.colecao ?? id]));
  return Object.keys(PLANTAS_INCLUIDAS)
    .filter((id) => !usadas.has(id))
    .map((id) => [id, plantaIncluida(id)]);
}
