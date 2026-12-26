import { describe, expect, test } from 'vitest';
import { derivar } from '../src/geometria';
import { validar } from '../src/modelo/validacao';
import { plantaIncluida } from '../src/plantas';
import { bateSol, solDoDia, solNoPiso } from '../src/sol/incidencia';
import { CIDADES, cidadeProvavel } from '../src/sol/cidades';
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

test('sem cidade na planta, vale a do fuso do aparelho', () => {
  expect(cidadeProvavel('America/Campo_Grande').nome).toBe('Campo Grande');
  expect(cidadeProvavel('America/Recife').nome).toBe('Recife');
  expect(cidadeProvavel('Europe/Lisbon').nome).toBe('Brasília');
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

describe('sol dentro de casa', () => {
  const G = derivar(plantaIncluida('apartamento-com-sacada'));
  const no = (data: string, h: number) => paraOSol(posicaoDoSol(diaDoAno(data), h, CG), 0);
  const horas = (data: string) =>
    Object.fromEntries(solDoDia(G, diaDoAno(data), CG, 0).map((s) => [s.v.ab.id, s.horas] as const));

  test('a sacada a oeste só pega sol à tarde', () => {
    for (const data of ['2026-03-20', '2026-06-21', '2026-12-21']) {
      const g = horas(data).g1!;
      expect(g.length, data).toBeGreaterThan(0);
      for (const [a] of g) expect(a).toBeGreaterThan(11);
    }
  });
  test('as janelas ao sul não pegam sol direto no inverno, e pegam no verão', () => {
    expect(horas('2026-06-21').j4).toEqual([]);
    expect(horas('2026-12-21').j4!.length).toBeGreaterThan(0);
  });
  test('as fachadas olham para os lados certos', () => {
    const lado = Object.fromEntries(solDoDia(G, 1, CG, 0).map((s) => [s.v.ab.id, ladoDo(s.azimute)]));
    expect(lado).toMatchObject({ g1: 'oeste', v1: 'oeste', j1: 'sul', j4: 'sul', j5: 'sul' });
  });
  test('teto e parede barram; a mancha no piso fica perto da janela', () => {
    expect(bateSol(G, [180, 130, 1], [0, 0, 1])).toBe(false);
    expect(bateSol(G, [-5, 130, 100], [0, 0, 1])).toBe(false); // no vão da porta de vidro
    expect(solNoPiso(G, no('2026-06-21', 12)).length).toBe(0);
    const tarde = solNoPiso(G, no('2026-09-22', 17));
    expect(tarde.length).toBeGreaterThan(0);
    for (const [x, , l] of tarde) expect(x + l).toBeLessThan(540);
  });
  test('o prédio vizinho tira sol da sacada', () => {
    const sozinho = derivar({ ...G.P, vizinhos: [] });
    const total = (g: typeof G) =>
      solDoDia(g, diaDoAno('2026-06-21'), CG, 0)
        .find((s) => s.v.ab.id === 'g1')!
        .horas.reduce((t, [a, b]) => t + b - a, 0);
    expect(total(G)).toBeLessThan(total(sozinho));
  });
  test('norte, lugar e vizinhos são conferidos na importação', () => {
    const p = plantaIncluida('apartamento-com-sacada');
    expect(validar({ ...p, lugar: CG })).toEqual([]);
    expect(validar({ ...p, norte: 'cima' }).length).toBe(1);
    expect(validar({ ...p, lugar: { nome: 'X', lat: 200, lon: 0, fuso: 0 } }).length).toBe(1);
    expect(validar({ ...p, vizinhos: [{ x: 1 }] }).length).toBe(1);
  });
});

test('construção com topo só faz sombra até a altura dela', () => {
  const p = plantaIncluida('apartamento-com-sacada');
  const G = derivar({ ...p, vizinhos: [{ x: -3000, y: -500, l: 1000, p: 1500, h: 900 }] });
  const raio = (altura: number) => paraOSol({ altura, azimute: 270 }, 0);
  expect(bateSol(G, [-60, 150, 120], raio(10))).toBe(false);
  expect(bateSol(G, [-60, 150, 120], raio(40))).toBe(true);
});
