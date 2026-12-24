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
/** Plantas do aplicativo que ainda não estão entre as da pessoa: [id, planta]. A cópia de uma delas também conta. */
export function plantasQueFaltam(tem: Record<string, Planta>): [string, Planta][] {
  const usadas = new Set(Object.entries(tem).flatMap(([id, p]) => [id, p.colecao ?? id]));
  return Object.keys(PLANTAS_INCLUIDAS)
    .filter((id) => !usadas.has(id))
    .map((id) => [id, plantaIncluida(id)]);
}
