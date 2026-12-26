import { expect, test } from 'vitest';
import { T, chavePreco, estimar, precoDe, somar, temPreco } from '../src/catalogo';
import { criar } from '../src/acoes/criar';
import { itensDoEstilo } from './exemplo';

test('todo móvel e toda luminária têm preço; ponto elétrico e peça fixa não', () => {
  for (const [t, q] of Object.entries(T)) {
    const compra = q.mod === 'moveis' || q.mod === 'luz';
    expect(temPreco({ t }), t).toBe(compra);
    if (compra) expect(estimar(criar(t)).v, t).toBeGreaterThan(0);
  }
});
test('o que é feito por medida custa mais quando cresce, e o resto não', () => {
  expect(estimar(criar('mbal', { w: 240 })).v).toBeGreaterThan(estimar(criar('mbal', { w: 120 })).v);
  expect(estimar(criar('fridge', { w: 70 })).v).toBe(estimar(criar('fridge')).v);
});
test('o preço anotado vale para a peça de mesmas medidas, e zero conta como zero', () => {
  const a = criar('sofa');
  const anotados = { [chavePreco(a)]: { v: 0 } };
  expect(precoDe(criar('sofa', { x: 90, n: 'Sofá da sala' }), anotados)).toBe(0);
  expect(precoDe(criar('sofa', { w: 200 }), anotados)).toBe(estimar(a).v);
  expect(somar([a, criar('to10')], {})).toBe(estimar(a).v);
});
test('a chave serve de nome de documento, e muda com as portas do armário', () => {
  for (const t of Object.keys(T)) expect(chavePreco(criar(t, { w: 79.5 }))).toMatch(/^[\w,-]+$/);
  const arm = [{ l: 1, v: [{ a: 1, f: 'vazado' as const }] }];
  expect(chavePreco(criar('mbal', { arm }))).not.toBe(chavePreco(criar('mbal')));
});
test('o estilo de custo benefício sai mais barato que o industrial', () => {
  expect(somar(itensDoEstilo('custo-beneficio'), {})).toBeLessThan(somar(itensDoEstilo('industrial'), {}));
});
