import { describe, expect, test } from 'vitest';
import { limparPlanta } from '../src/modelo/validacao';
import { PLANTAS_INCLUIDAS, atualizarInterruptores, completar, plantaIncluida } from '../src/plantas';
import type { Item, Planta } from '../src/modelo/tipos';

/** Como a planta era salva quando o escritório se chamava "Quarto 2". */
const antiga = (id: string): Planta =>
  JSON.parse(
    JSON.stringify(plantaIncluida(id)).replaceAll('Escritório', 'Quarto 2').replaceAll('escritório', 'quarto 2'),
  );
const interruptor = (n: string) => [{ id: 'i', t: 'int1', n, x: 0, y: 0, r: 0, w: 8, d: 3 }] as Item[];

describe.each(Object.keys(PLANTAS_INCLUIDAS))('escritório em %s', (id) => {
  test('o cômodo q2 se chama Escritório', () => {
    expect(plantaIncluida(id).comodos.find((c) => c.id === 'q2')!.nome).toBe('Escritório');
  });
  test('uma cópia salva com o nome antigo ganha o novo', () => {
    expect(antiga(id)).not.toEqual(plantaIncluida(id));
    expect(completar(limparPlanta(antiga(id)))).toEqual(plantaIncluida(id));
  });
  test('o nome que a pessoa escolheu fica', () => {
    const p = antiga(id);
    p.comodos.find((c) => c.id === 'q2')!.nome = 'Quarto de visitas';
    expect(completar(limparPlanta(p)).comodos.find((c) => c.id === 'q2')!.nome).toBe('Quarto de visitas');
  });
});
test('o interruptor de uma decoração salva acompanha, menos em planta de fora do aplicativo', () => {
  const p = plantaIncluida('apartamento-com-sacada');
  const daqui = interruptor('Interruptor: Quarto 2');
  atualizarInterruptores(p, daqui);
  expect(daqui[0]!.n).toBe('Interruptor: Escritório');
  const { colecao: _, ...deFora } = p;
  const outra = interruptor('Interruptor: Quarto 2');
  atualizarInterruptores(deFora, outra);
  expect(outra[0]!.n).toBe('Interruptor: Quarto 2');
});
