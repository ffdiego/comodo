import { expect, test } from 'vitest';
import { criar } from '../src/acoes/criar';
import { deCostas, type EstadoCena } from '../src/cena/malha';
import { derivar } from '../src/geometria';
import { plantaIncluida } from '../src/plantas';

const G = derivar(plantaIncluida('apartamento-com-sacada'));
const E: EstadoCena = { G, itens: [], noite: false, piso: 'c' };
/** câmera ao sul: o que olha para o norte aparece de costas */
const longe = (_: number, y: number) => y < -0.02;

test('quadro e espelho somem vistos por trás, com as paredes baixas', () => {
  for (const t of ['qnave', 'espc', 'neon']) {
    expect(deCostas(E, criar(t, { r: 180 }), longe), t).toBe(true);
    expect(deCostas(E, criar(t, { r: 0 }), longe), t).toBe(false);
  }
});
test('continuam à mostra com paredes inteiras, selecionados, ou quando não são de parede', () => {
  const q = criar('qnave', { r: 180 });
  expect(deCostas({ ...E, paredes: 'inteiras' }, q, longe)).toBe(false);
  expect(deCostas({ ...E, sel: q.id }, q, longe)).toBe(false);
  expect(deCostas(E, criar('sofa', { r: 180 }), longe)).toBe(false);
});
