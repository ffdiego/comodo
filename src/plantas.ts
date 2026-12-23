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
