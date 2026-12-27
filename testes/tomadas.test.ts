import { describe, expect, test } from 'vitest';
import { criar } from '../src/acoes/criar';
import { tomadasDe } from '../src/eletrica';
import { derivar } from '../src/geometria';
import { validar } from '../src/modelo/validacao';
import { completar, plantaIncluida } from '../src/plantas';

const G = derivar(plantaIncluida('apartamento-com-sacada'));
const sala = G.comodos.find((c) => c.id === 'sala')!;
const peca = (t: string, x: number) => criar(t, { id: t + x, x, y: 40 });

describe('tomadas que faltam', () => {
  test('aparelhos próximos dividem um ponto e os distantes não', () => {
    const t = tomadasDe(sala, [peca('tvp', 100), peca('sbar', 110), peca('stand', 350)]);
    expect(t.pontos.map((p) => p.itens.map((i) => i.t))).toEqual([['tvp', 'sbar'], ['stand']]);
    expect(t).toMatchObject({ precisa: 2, tem: 3, faltam: 0 });
  });
  test('aparelho forte não divide', () => {
    const t = tomadasDe(sala, [peca('espr', 100), peca('moed', 110), peca('fridge', 120), peca('tvp', 130)]);
    expect(t.precisa).toBe(3);
    expect(t.pontos.filter((p) => p.so).map((p) => p.a)).toEqual([20, 10]);
  });
  test('conta o que passa do que a obra entrega', () => {
    const L = ['espr', 'airf', 'micro', 'fridge', 'tvp'].map((t, k) => peca(t, 60 * k + 30));
    expect(tomadasDe(sala, L).faltam).toBe(2);
  });
  test('pontos desenhados, móveis sem tomada e ar-condicionado não entram', () => {
    expect(tomadasDe(sala, [peca('to10d', 50), peca('sofa', 100), peca('ar', 200)]).precisa).toBe(0);
  });
  test('sem a quantidade na planta não diz que falta', () => {
    const { tomadas: _, ...c } = sala;
    expect(tomadasDe(c, [peca('tvp', 100)])).toMatchObject({ precisa: 1 });
    expect(tomadasDe(c, [peca('tvp', 100)]).faltam).toBeUndefined();
  });
});
test('uma planta salva antes ganha as quantidades, e a que a pessoa pôs fica', () => {
  const p = plantaIncluida('apartamento-com-sacada');
  for (const c of p.comodos) delete c.tomadas;
  p.comodos.find((c) => c.id === 'q2')!.tomadas = 4;
  const tem = Object.fromEntries(completar(p).comodos.map((c) => [c.id, c.tomadas]));
  expect(tem).toMatchObject({ sala: 3, coz: 5, suite: 2, bs: 1, bc: 1, q2: 4 });
  expect(tem.var).toBeUndefined();
});
test('a quantidade precisa ser um número inteiro', () => {
  const p = plantaIncluida('apartamento-com-sacada');
  p.comodos[0]!.tomadas = 1.5;
  expect(validar(p)).toHaveLength(1);
});
