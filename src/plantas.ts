import { lerPlanta } from './modelo/arquivo';
import { limparDecoracao } from './modelo/validacao';
import type { DecoracaoPadrao, Planta } from './modelo/tipos';

// Todo arquivo .planta.json da pasta plantas/ entra na biblioteca do aplicativo.
const textos = import.meta.glob<string>('../plantas/*.planta.json', { query: '?raw', import: 'default', eager: true });

export const PLANTAS_INCLUIDAS: Record<string, string> = Object.fromEntries(
  Object.entries(textos).map(([caminho, t]) => [caminho.split('/').pop()!.replace('.planta.json', ''), t]),
);
// Outras decorações prontas de uma planta, no arquivo com o mesmo nome e final .estilos.json.
const estilos = import.meta.glob<DecoracaoPadrao[]>('../plantas/*.estilos.json', { import: 'default', eager: true });

/** Decorações que vêm no aplicativo além da padrão. */
export const estilosIncluidos = (id: string): DecoracaoPadrao[] =>
  (estilos[`../plantas/${id}.estilos.json`] ?? []).map((d) => ({ ...limparDecoracao(d), nome: d.nome }));

export const PLANTA_INICIAL = 'apartamento-com-sacada';

export function plantaIncluida(id: string): Planta {
  const r = lerPlanta(PLANTAS_INCLUIDAS[id] ?? '');
  if (!r.ok) throw Error(`plantas/${id}.planta.json: ${r.erros.join(' ')}`);
  return r.planta;
}
