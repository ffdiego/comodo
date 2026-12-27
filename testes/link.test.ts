import { describe, expect, it } from 'vitest';
import { escreverLink, lerLink, type Link } from '../src/modelo/link';

const casos: [string, Link][] = [
  [
    '#/apartamento-com-sacada/industrial/escritorio/mesa-no-meio',
    { planta: 'apartamento-com-sacada', comodo: 'escritorio', deco: 'industrial/mesa-no-meio', outros: {} },
  ],
  ['#/p/industrial/sala', { planta: 'p', comodo: 'sala', deco: 'industrial', outros: {} }],
  ['#/p/-/sala', { planta: 'p', comodo: 'sala', deco: '', outros: {} }],
  ['#/p/industrial', { planta: 'p', comodo: '', deco: 'industrial', outros: {} }],
  [
    '#/p/industrial?sala=industrial/mesa-para-quatro',
    { planta: 'p', comodo: '', deco: 'industrial', outros: { sala: 'industrial/mesa-para-quatro' } },
  ],
  ['#/p?sala=japandi&suite=urss', { planta: 'p', comodo: '', deco: '', outros: { sala: 'japandi', suite: 'urss' } }],
];
describe('link da decoração', () => {
  it.each(casos)('%s vai e volta', (texto, link) => {
    expect(escreverLink(link)).toBe(texto);
    expect(lerLink(texto)).toEqual(link);
  });
  it('ignora endereço que não é link', () => {
    for (const h of ['', '#', '#/', '#sala']) expect(lerLink(h)).toBeNull();
  });
});
