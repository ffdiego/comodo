import { describe, expect, test } from 'vitest';
import { CIDADES } from '../src/sol/cidades';
import { azimuteDe, diaDoAno, ladoDo, nascerEPor, naPlanta, paraOSol, posicaoDoSol } from '../src/sol/posicao';

const cidade = (n: string) => CIDADES.find((c) => c.nome === n)!;
const CG = cidade('Campo Grande');

describe('posição do sol', () => {
  test('dia do ano', () => {
    expect(diaDoAno('2026-01-01')).toBe(1);
    expect(diaDoAno('2026-12-31')).toBe(365);
    expect(diaDoAno('2028-12-31')).toBe(366);
  });
  test('ao meio-dia solar a altura é 90 menos a distância entre latitude e declinação', () => {
    for (const [data, dec] of [
      ['2026-06-21', 23.44],
      ['2026-12-21', -23.44],
      ['2026-03-20', 0],
    ] as const) {
      const [a, b] = nascerEPor(diaDoAno(data), CG)!;
      const p = posicaoDoSol(diaDoAno(data), (a + b) / 2, CG);
      expect(p.altura).toBeCloseTo(90 - Math.abs(CG.lat - dec), 0);
    }
  });
  test('no inverno o sol do meio-dia fica ao norte; no fim de dezembro, em Campo Grande, um pouco ao sul', () => {
    const lado = (data: string) => {
      const [a, b] = nascerEPor(diaDoAno(data), CG)!;
      return ladoDo(posicaoDoSol(diaDoAno(data), (a + b) / 2, CG).azimute);
    };
    expect(lado('2026-06-21')).toBe('norte');
    expect(lado('2026-12-21')).toBe('sul');
  });
  test('nasce a leste e se põe a oeste, com a altura perto de zero', () => {
    const dia = diaDoAno('2026-09-22');
    const [a, b] = nascerEPor(dia, CG)!;
    expect(posicaoDoSol(dia, a, CG).azimute).toBeCloseTo(90, -1);
    expect(posicaoDoSol(dia, b, CG).azimute).toBeCloseTo(270, -1);
    expect(posicaoDoSol(dia, a, CG).altura).toBeCloseTo(-0.83, 0);
    expect(b - a).toBeGreaterThan(12);
    expect(b - a).toBeLessThan(12.3);
  });
  test('perto do polo há dia sem nascer do sol', () => {
    expect(nascerEPor(diaDoAno('2026-06-21'), { lat: 80, lon: 0, fuso: 0 })).toBeNull();
  });
});

describe('na planta', () => {
  test('o norte gira com o desenho', () => {
    const perto = (p: readonly number[], q: number[]) => q.forEach((v, k) => expect(p[k]).toBeCloseTo(v));
    perto(naPlanta(0, 0), [0, -1]); // para cima
    perto(naPlanta(90, 0), [1, 0]); // leste à direita
    perto(naPlanta(0, 90), [1, 0]); // norte à direita
    perto(paraOSol({ altura: 90, azimute: 12 }, 40), [0, 0, 1]);
    for (const a of [0, 77, 200, 359]) expect(azimuteDe(naPlanta(a, 130), 130)).toBeCloseTo(a);
  });
});
