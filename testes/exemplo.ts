import { juntar } from '../src/modelo/comodos';
import type { Item } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { colecaoDe } from '../src/prontas';

/** Peças do apartamento de exemplo com o mesmo estilo em todos os cômodos. */
export function itensDoEstilo(estilo: string): Item[] {
  const { prontas } = colecaoDe('', plantaIncluida('apartamento-com-sacada'));
  return juntar(Object.fromEntries(prontas.filter((d) => d.estilo === estilo && !d.layout).map((d) => [d.comodo, d])))
    .casa.itens;
}
