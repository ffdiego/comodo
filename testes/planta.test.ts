import { describe, expect, test } from 'vitest';
import { T } from '../src/catalogo';
import { sugerir, conferirEletrica } from '../src/eletrica';
import { derivar } from '../src/geometria';
import { comDecoracaoPadrao, escreverPlanta, lerPlanta, nomeDoArquivo } from '../src/modelo/arquivo';
import type { Item, Planta } from '../src/modelo/tipos';
import { limparPlanta } from '../src/modelo/validacao';
import { PLANTAS_INCLUIDAS, plantaIncluida, plantasQueFaltam } from '../src/plantas';

const casa = (): Planta => ({
  formato: 'planta-simples/1',
  nome: 'Casa de teste',
  peDireito: 260,
  paredes: [
    { id: 'a', x1: 0, y1: 0, x2: 400, y2: 0, e: 10 },
    { id: 'b', x1: 400, y1: 0, x2: 400, y2: 300, e: 10 },
    { id: 'c', x1: 400, y1: 300, x2: 0, y2: 300, e: 10 },
    { id: 'd', x1: 0, y1: 300, x2: 0, y2: 0, e: 10 },
  ],
  aberturas: [{ id: 'p', tipo: 'porta', parede: 'a', pos: 100, l: 80, h: 210, dobradica: 'inicio', lado: 1 }],
  comodos: [{ id: 's', nome: 'Sala', tipo: 'sala', areas: [{ x: 5, y: 5, l: 390, p: 290 }] }],
  blocos: [],
  fixos: [],
});

describe('plantas que vêm no aplicativo', () => {
  test.each(Object.keys(PLANTAS_INCLUIDAS))('%s é válida', (id) => {
    const p = plantaIncluida(id);
    expect(derivar(p).comodos.length).toBeGreaterThan(0);
    for (const i of p.decoracaoPadrao?.itens ?? []) expect(T[i.t], i.t).toBeDefined();
  });
});

describe('arquivo da planta', () => {
  test('exportar e importar devolve a mesma planta', () => {
    for (const p of [casa(), plantaIncluida('apartamento-com-sacada')]) {
      const r = lerPlanta(escreverPlanta(p));
      expect(r.ok && r.planta).toEqual(p);
    }
  });
  test('arquivo antigo, sem decoração padrão, continua valendo', () => {
    const r = lerPlanta(JSON.stringify(casa()));
    expect(r.ok && r.planta.decoracaoPadrao).toBeUndefined();
  });
  test('guarda só a decoração, sem nada da versão', () => {
    const v = { piso: 'c' as const, acab: { a: 'k' }, itens: [], circuitos: [], ord: 5, planta: 'x' };
    expect(comDecoracaoPadrao(casa(), v, 'Base').decoracaoPadrao).toEqual({
      nome: 'Base',
      piso: 'c',
      acab: { a: 'k' },
      itens: [],
      circuitos: [],
    });
  });
  test.each([
    ['texto solto', 'oi'],
    ['lista', '[]'],
    ['nulo', 'null'],
    ['outro formato', JSON.stringify({ ...casa(), formato: 'outro' })],
    [
      'porta em parede que não existe',
      JSON.stringify({ ...casa(), aberturas: [{ ...casa().aberturas[0], parede: 'z' }] }),
    ],
    ['medida que não é número', JSON.stringify({ ...casa(), paredes: [{ ...casa().paredes[0], x1: 'a' }] })],
  ])('recusa %s e explica', (_, texto) => {
    const r = lerPlanta(texto);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros[0]).toMatch(/\w/);
  });
  test('descarta da decoração o que não existe no catálogo', () => {
    const itens = [{ id: 'x', t: 'constructor', n: '?', x: 0, y: 0, r: 0, w: 1, d: 1 }];
    const r = lerPlanta(JSON.stringify({ ...casa(), decoracaoPadrao: { piso: 'c', acab: {}, itens, circuitos: [] } }));
    expect(r.ok ? r.planta.decoracaoPadrao?.itens : []).toEqual([]);
  });
  test('nome do arquivo sem acento nem espaço', () => {
    expect(nomeDoArquivo({ ...casa(), nome: 'Casa da Vó / térreo' })).toBe('casa-da-vo-terreo.planta.json');
  });
});

describe('geometria', () => {
  const G = derivar(casa());
  test('área e cômodo de um ponto', () => {
    expect(G.comodos[0]!.area).toBeCloseTo(11.31, 2);
    expect(G.comodo(200, 150)?.id).toBe('s');
    expect(G.comodo(900, 150)).toBeFalsy();
  });
  test('a luz para na parede', () => {
    const r = G.alcance(200, 150);
    expect(Math.min(...r)).toBeGreaterThan(130);
    expect(r).toHaveLength(G.N);
  });
});

test('a sugestão elétrica cobre o mínimo e não se repete', () => {
  const G = derivar(casa());
  let n = 0;
  const novo = (t: string, o?: Partial<Item>): Item => ({ ...base(t), id: `i${n++}`, ...o });
  const base = (t: string) => ({ t, n: T[t]!.n, x: 0, y: 0, r: 0, w: T[t]!.w, d: T[t]!.d }) as Item;
  const s = sugerir(G, [], [], novo);
  expect(s.itens.length).toBeGreaterThanOrEqual(3);
  expect(sugerir(G, s.itens, s.circuitos, novo).itens).toHaveLength(0);
  expect(conferirEletrica(G, s.itens, s.circuitos).filter((a) => /tomada/i.test(a[1]))).toEqual([]);
});
test('a biblioteca oferece só as plantas do aplicativo que a pessoa não tem', () => {
  const com = plantaIncluida('apartamento-com-sacada');
  const outras = ['apartamento-sem-varanda', 'apartamento-terreo'];
  const ids = (tem: Record<string, Planta>) => plantasQueFaltam(tem).map(([id]) => id);
  expect(ids({ casa: casa() })).toEqual(['apartamento-com-sacada', ...outras]);
  expect(ids({ 'apartamento-com-sacada': com })).toEqual(outras);
  expect(ids({ 'outro-nome': com })).toEqual(outras); // cópia com outro id
});
test('a planta do térreo salva com o nome antigo continua com as decorações dela', () => {
  const antiga = {
    ...plantaIncluida('apartamento-terreo'),
    nome: 'Apartamento sem sacada',
    colecao: 'apartamento-sem-sacada',
  };
  const p = limparPlanta(antiga);
  expect(p).toMatchObject({ nome: 'Apartamento térreo', colecao: 'apartamento-terreo' });
  expect(plantasQueFaltam({ 'apartamento-sem-sacada': p }).map(([id]) => id)).not.toContain('apartamento-terreo');
  expect(limparPlanta({ ...antiga, nome: 'Casa da praia' }).nome).toBe('Casa da praia');
});
