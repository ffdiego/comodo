import { describe, expect, test } from 'vitest';
import { criar } from '../src/acoes/criar';
import { T, divisoes, ehArmario } from '../src/catalogo';
import { FOLGA_AR, base, conferir, derivar, trocadas, type Faixa } from '../src/geometria';
import {
  MENOR,
  coluna,
  descreverArmario,
  limparArmario,
  maisColuna,
  maisVao,
  medir,
  menosColuna,
  menosVao,
  mudarVao,
  nicho,
  vaosDoArmario,
} from '../src/modelo/marcenaria';
import { limparDecoracao } from '../src/modelo/validacao';
import type { Item, Peca } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { itensDoEstilo } from './exemplo';

const soma = (L: number[]) => L.reduce((a, b) => a + b, 0);

describe('divisórias do armário', () => {
  const arm = [coluna(1), coluna(1, nicho('vazado', 1), nicho('porta', 3))];
  test('os vãos preenchem o armário inteiro, acima do rodapé', () => {
    const v = vaosDoArmario(arm, 200, 208, 8);
    expect(v).toHaveLength(3);
    expect(soma(v.map((q) => (q.x1 - q.x0) * (q.z1 - q.z0)))).toBeCloseTo(200 * 200);
    expect(v[1]).toMatchObject({ c: 1, k: 0, x0: 100, x1: 200, z0: 158, z1: 208 });
  });
  test('dividir e tirar mantém a medida total', () => {
    expect(soma(maisColuna(arm, 0).map((c) => c.l))).toBe(2);
    expect(menosColuna(arm, 0)).toEqual([{ ...arm[1], l: 2 }]);
    expect(maisVao(arm, 1, 1)[1]!.v.map((v) => v.a)).toEqual([1, 1.5, 1.5]);
    expect(menosVao(arm, 1, 0)[1]!.v).toEqual([nicho('porta', 4)]);
    expect(menosVao(arm, 0, 0)).toBe(arm);
  });
  test('mudar um vão não mexe no original', () => {
    expect(mudarVao(arm, 0, 0, { f: 'vazado' })[0]!.v[0]!.f).toBe('vazado');
    expect(arm[0]!.v[0]!.f).toBe('porta');
  });
  test('medir tira a diferença da parte vizinha, sem espremer demais', () => {
    expect(medir([1, 1, 1], 180, 0, 80)).toEqual([80, 40, 60]);
    expect(medir([1, 1], 100, 1, 500)).toEqual([MENOR, 100 - MENOR]);
    expect(medir([1], 100, 0, 50)).toEqual([100]);
  });
  test('descarta divisões estragadas e guarda as boas', () => {
    expect(limparArmario('x')).toBeUndefined();
    expect(limparArmario([{ l: -1, v: [] }, null])).toBeUndefined();
    expect(
      limparArmario([
        {
          l: 5,
          v: [
            { a: 1, f: 'porta' },
            { a: 1, f: 'nada' },
          ],
        },
      ]),
    ).toEqual([coluna(5)]);
    const i = { ...criar('mbal'), arm: 'x' as never };
    expect(divisoes(limparDecoracao({ itens: [i] }).itens[0]!)).toEqual(T.mbal!.o!.arm);
  });
  test('descrição para o marceneiro', () => {
    expect(descreverArmario(arm, 200, 208, 8)).toBe(
      'coluna de 100 cm: com porta 200; coluna de 100 cm: vazado 50, com porta 150',
    );
    expect(ehArmario({ t: 'cab' })).toBe(false);
  });
});

describe('cozinha da decoração padrão', () => {
  const p = plantaIncluida('apartamento-com-sacada');
  const G = derivar(p);
  const itens = itensDoEstilo('industrial');
  const faixa =
    (L: Item[]) =>
    (i: Peca): Faixa => {
      const z = base(i, L, p.fixos);
      return [z, z + (i.h || T[i.t]!.h)];
    };
  test('cabe sem nenhum aviso', () => {
    expect(conferir(G, itens, faixa(itens))).toEqual([]);
  });
  test('a pedra nova substitui a pia da planta, e a cuba e o cooktop apoiam nela', () => {
    expect([...trocadas(itens, p.fixos)]).toEqual(['f2']);
    for (const t of ['cuba', 'cook'])
      expect(
        base(
          itens.find((i) => i.t === t)!,
          itens,
          p.fixos,
        ),
      ).toBe(90);
  });
  test('avisa quando algo tampa a saída de ar', () => {
    const ar = p.fixos.find((f) => f.t === 'fxven')!;
    const no = (y: number) => [criar('wash', { x: ar.x, y, r: 180 })];
    const avisos = (L: Item[]) => conferir(G, L, faixa(L)).filter((a) => a[1].includes('tampa'));
    expect(avisos(no(547))).toHaveLength(1);
    expect(avisos(no(579 - FOLGA_AR - 34))).toHaveLength(0);
  });
});
