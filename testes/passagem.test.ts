import { describe, expect, test } from 'vitest';
import { criar } from '../src/acoes/criar';
import { circular, derivar } from '../src/geometria';
import type { Item, Planta } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { colecaoDe } from '../src/prontas';

const P = plantaIncluida('apartamento-com-sacada');
const G = derivar(P);
const { prontas } = colecaoDe('apartamento-com-sacada', P);
const medir = (id: string) => {
  const d = prontas.find((q) => q.id === id)!;
  return circular(
    G,
    G.comodos.find((c) => c.id === d.comodo)!,
    d.itens,
  );
};

describe('passagem mais estreita, um quarto de 4 x 3 m com a porta à esquerda', () => {
  const quarto = derivar({
    ...P,
    paredes: [
      { id: 'o', x1: -5, y1: 0, x2: -5, y2: 300, e: 10 },
      { id: 'n', x1: 0, y1: -5, x2: 400, y2: -5, e: 10 },
      { id: 'l', x1: 405, y1: 0, x2: 405, y2: 300, e: 10 },
      { id: 's', x1: 0, y1: 305, x2: 400, y2: 305, e: 10 },
    ],
    aberturas: [{ id: 'p', tipo: 'porta', nome: 'Porta', parede: 'o', pos: 20, l: 80 }],
    comodos: [{ id: 'q', nome: 'Quarto', tipo: 'quarto', areas: [{ x: 0, y: 0, l: 400, p: 300 }] }],
    blocos: [],
    fixos: [],
  } as Planta);
  const c = quarto.comodos[0]!;
  const cama = criar('single', { id: 'cama', x: 350, y: 200 });
  const movel = (y: number, d: number): Item => criar('box', { id: 'm', n: 'Divisória', x: 200, y, w: 20, d });
  test('mede o vão entre um móvel e a parede, e diz onde ele fica', () => {
    const { passagem, livre } = circular(quarto, c, [cama, movel(120, 240)]);
    expect(passagem!.cm).toBeCloseTo(60, 0);
    expect([...passagem!.entre].sort()).toEqual(['', 'Divisória']);
    expect(passagem!.linha.flat().every((v) => v >= 189)).toBe(true);
    expect(livre).toBeCloseTo((400 * 300 - 88 * 188 - 20 * 240) / 1e4, 0);
  });
  test('diz quando não dá para chegar', () => {
    expect(circular(quarto, c, [cama, movel(150, 300)]).passagem).toMatchObject({ cm: 0, fechado: cama.n });
  });
  test('sem ter aonde ir, não há o que medir', () => {
    expect(circular(quarto, c, []).passagem).toBeNull();
  });
  test('tapete e quadro não atrapalham', () => {
    const antes = circular(quarto, c, [cama]);
    const L = [cama, criar('rug', { id: 't', x: 200, y: 150 }), criar('qtrem', { id: 'k', x: 200, y: 1.5 })];
    expect(circular(quarto, c, L)).toEqual(antes);
  });
});
test('nos layouts que vêm no aplicativo bate com as medidas da planta', () => {
  // a quina do guarda-roupa até a quina da parede, na entrada da suíte
  expect(medir('suite/industrial').passagem!.cm).toBeCloseTo(50, 0);
  expect(medir('suite/industrial/entrada-larga').passagem!.cm).toBeCloseTo(85, 0);
  // o balcão de café estreita o corredor da cozinha
  expect(medir('coz/industrial/cafe-na-parede').passagem!.cm).toBeLessThan(medir('coz/industrial').passagem!.cm);
});
