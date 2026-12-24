import { describe, expect, test } from 'vitest';
import { CameraPessoa } from '../src/cena/camera';
import { CORPO, andar, derivar, distancia, entrada, obstaculos } from '../src/geometria';
import type { Ponto, Ponto3 } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { itensDoEstilo } from './exemplo';

const planta = plantaIncluida('apartamento-com-sacada');
const itens = itensDoEstilo('industrial');
const G = derivar(planta);
const vazia = obstaculos(G, []);
const ir = (p: Ponto, dx: number, dy: number) => andar(p, dx, dy, vazia);

describe('andar', () => {
  test('a parede para, e quem vai de lado escorrega nela', () => {
    const [x, y] = ir([200, 130], 60, -400);
    expect(y).toBeCloseTo(CORPO, 0);
    expect(x).toBeGreaterThan(240);
  });
  test('passa pela porta aberta da suíte e não pela de entrada, que está fechada', () => {
    expect(G.em(...ir([40, 326], -120, 0))?.id).toBe('suite');
    expect(ir([480, 50], 300, 0)[0]).toBeLessThan(540);
  });
  test('sai para a varanda pela porta de vidro, e o guarda-corpo segura', () => {
    const p = ir([40, 135], -120, 0);
    expect(G.em(...p)?.id).toBe('var');
    expect(ir(p, -500, 0)[0]).toBeGreaterThan(-145);
  });
  test('começa em um lugar livre em todos os cômodos', () => {
    const L = obstaculos(G, itens);
    for (const c of G.comodos) {
      const { p, olha } = entrada(G, itens, c);
      expect(G.em(...p)?.id, c.nome).toBe(c.id);
      expect(Math.min(...L.map(([a, b]) => distancia(p, a, b))), c.nome).toBeGreaterThanOrEqual(CORPO - 0.1);
      expect(Math.hypot(...olha)).toBeCloseTo(1);
    }
  });
});

describe('câmera de quem anda', () => {
  const c = new CameraPessoa();
  c.p = [100, 100, 160];
  c.olhar([0, -1]);
  c.el = 0;
  const naTela = (q: Ponto3): number[] => {
    const m = c.matriz(800, 600);
    const v = [0, 1, 2, 3].map((j) => m[j]! * q[0] + m[4 + j]! * q[1] + m[8 + j]! * q[2] + m[12 + j]!);
    return [v[0]! / v[3]!, v[1]! / v[3]!, v[2]! / v[3]!, v[3]!];
  };
  test('o que está à frente fica no meio, a direita à direita e o alto em cima', () => {
    const [x, y, z, w] = naTela([100, 0, 160]);
    expect([x, y]).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(w).toBeCloseTo(100);
    expect(Math.abs(z!)).toBeLessThan(1);
    expect(naTela([130, 0, 160])[0]).toBeGreaterThan(0);
    expect(naTela([100, 0, 200])[1]).toBeGreaterThan(0);
  });
  test('o raio de um pixel volta ao ponto desenhado nele', () => {
    const q: Ponto3 = [140, 10, 120];
    const [x, y] = naTela(q);
    const r = c.raio((x! + 1) * 400, (1 - y!) * 300, 800, 600);
    const t = (q[1] - r.o[1]) / r.c[1];
    expect(t).toBeLessThan(0);
    expect(r.o[0] + r.c[0] * t).toBeCloseTo(q[0], 1);
    expect(r.o[2] + r.c[2] * t).toBeCloseTo(q[2], 1);
  });
});
