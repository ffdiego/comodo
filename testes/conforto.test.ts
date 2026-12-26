import { describe, expect, test } from 'vitest';
import {
  AJUSTES,
  CLIMAS,
  ESTACOES,
  areaAberta,
  diaTipo,
  dimensionar,
  faixaDe,
  naRua,
  preparar,
  simular,
  valendo,
  type Ajustes,
} from '../src/conforto';
import { criar } from '../src/acoes/criar';
import { derivar } from '../src/geometria';
import { bateSol } from '../src/conforto/sol';
import type { Item, Planta } from '../src/modelo/tipos';
import { limparPlanta, validar } from '../src/modelo/validacao';
import { PLANTAS_INCLUIDAS, completar, plantaIncluida } from '../src/plantas';

/** Quarto de 4 × 3 m com uma janela, que dá para o oeste quando `norte` é 270. */
const quarto = (o: Partial<Planta> = {}): Planta => ({
  formato: 'planta-simples/1',
  nome: 'Quarto',
  peDireito: 250,
  paredes: [
    { id: 'a', x1: 0, y1: 0, x2: 410, y2: 0, e: 10 },
    { id: 'b', x1: 405, y1: 5, x2: 405, y2: 305, e: 10 },
    { id: 'c', x1: 0, y1: 310, x2: 410, y2: 310, e: 10 },
    { id: 'd', x1: 5, y1: 5, x2: 5, y2: 305, e: 10 },
  ],
  aberturas: [{ id: 'j', tipo: 'janela', parede: 'a', pos: 100, l: 200, h: 120, peitoril: 100 }],
  comodos: [{ id: 'q', nome: 'Quarto', tipo: 'quarto', areas: [{ x: 10, y: 5, l: 390, p: 300 }] }],
  blocos: [],
  fixos: [],
  norte: 90,
  ...o,
});
const casa = (o: Partial<Planta> = {}, itens: Item[] = []) => preparar(derivar(quarto(o)), itens);
const pico = (c: ReturnType<typeof casa>, a: Partial<Ajustes> = {}, id = 'q') =>
  faixaDe(simular(c, 'verao', { ...AJUSTES, janelas: 'fechadas', ...a }).ar[id]!)[1];

test('a rua vai da mínima às 6h à máxima às 15h', () => {
  const d = diaTipo(CLIMAS[0]!, 'inverno');
  expect(naRua(d, 6)).toBeCloseTo(d.min);
  expect(naRua(d, 15)).toBeCloseTo(d.max);
  expect(d.max).toBeLessThan(diaTipo(CLIMAS[0]!, 'verao').max);
});

describe('o que esquenta e o que esfria', () => {
  test('janela para o oeste esquenta mais que para o sul', () => {
    // norte 90 aponta para a direita: a janela, em cima, olha para o oeste
    expect(pico(casa({ norte: 90 }))).toBeGreaterThan(pico(casa({ norte: 180 })) + 0.3);
  });
  test('cortina e película baixam o pico', () => {
    const cortina = criar('cortb', { x: 200, y: 12, w: 220 });
    expect(pico(casa({}, [cortina]))).toBeLessThan(pico(casa()) - 0.3);
    expect(pico(casa({ construcao: { vidro: 'pelicula' } }))).toBeLessThan(pico(casa()) - 0.3);
    // longe da janela não conta
    expect(pico(casa({}, [{ ...cortina, y: 200 }]))).toBeCloseTo(pico(casa()));
  });
  test('telhado e pintura escura esquentam', () => {
    expect(pico(casa({ construcao: { acima: 'cobertura' } }))).toBeGreaterThan(pico(casa()));
    expect(pico(casa({ construcao: { cor: 'escura' } }))).toBeGreaterThan(pico(casa()));
  });
  test('parede com vizinho não troca calor com a rua', () => {
    const c = casa({ paredes: quarto().paredes.map((w) => ({ ...w, divisa: 'vizinho' as const })) });
    // sobra a parede da janela, menos a janela dela
    expect(c.Z[0]!.fachadas).toHaveLength(1);
    expect(c.Z[0]!.vidros).toHaveLength(1);
  });
});

describe('ar-condicionado', () => {
  test('o tamanho sugerido segura a temperatura no dia de calor forte', () => {
    const c = casa();
    const a = dimensionar(c, 'q', AJUSTES);
    expect(a.pede).toBeGreaterThan(4000);
    expect(a.tamanho).toBeGreaterThanOrEqual(a.pede);
    const r = simular(c, 'verao', { ...AJUSTES, forte: true, ar: { comodo: 'q', btu: a.tamanho! } });
    expect(faixaDe(r.ar.q!, valendo('sempre'))[1]).toBeCloseTo(24, 1);
    const pequeno = simular(c, 'verao', { ...AJUSTES, forte: true, ar: { comodo: 'q', btu: a.pede / 2 } });
    expect(faixaDe(pequeno.ar.q!)[1]).toBeGreaterThan(24.5);
  });
  test('sala aberta para a cozinha conta a área das duas', () => {
    const c = preparar(derivar(plantaIncluida('apartamento-com-sacada')), []);
    const m2 = (id: string) => c.Z.find((z) => z.id === id)!.piso;
    expect(areaAberta(c, 'sala')).toBeCloseTo(m2('sala') + m2('coz') + m2('circ'));
    expect(areaAberta(c, 'suite')).toBeCloseTo(m2('suite'));
  });
});

test.each(Object.keys(PLANTAS_INCLUIDAS))('%s: temperaturas possíveis em todas as estações', (id) => {
  const c = preparar(derivar(plantaIncluida(id)), []);
  for (const [e] of ESTACOES) {
    const r = simular(c, e, AJUSTES);
    const [min, max] = faixaDe(r.rua);
    for (const v of Object.values(r.ar)) {
      expect(Math.min(...v)).toBeGreaterThan(min);
      expect(Math.max(...v)).toBeLessThan(max + 6);
    }
  }
});

test('o teto da varanda faz sombra com o sol alto e deixa passar o sol baixo', () => {
  const G = derivar(plantaIncluida('apartamento-com-sacada'));
  const vidro = G.vaos.find((v) => v.ab.id === 'v1')!;
  const p: [number, number] = [vidro.c[0] - 6, vidro.c[1]];
  expect(bateSol(G, p, 150, [-0.5, 0, 0.87])).toBe(false);
  expect(bateSol(G, p, 150, [-0.97, 0, 0.24])).toBe(true);
});

test('construção é conferida, e uma cópia antiga ganha o que faltava', () => {
  expect(validar(quarto({ construcao: { externas: 'papel' as never } }))).toHaveLength(1);
  const antiga = plantaIncluida('apartamento-terreo');
  delete antiga.construcao;
  for (const w of antiga.paredes) delete w.divisa;
  expect(completar(limparPlanta(antiga))).toEqual(plantaIncluida('apartamento-terreo'));
});
