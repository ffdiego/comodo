import { describe, expect, test } from 'vitest';
import { T, ehInterruptor } from '../src/catalogo';
import { conferirEletrica } from '../src/eletrica';
import { base, conferir, derivar, hit, poly } from '../src/geometria';
import { assinatura, juntar, nomeDe, repartir } from '../src/modelo/comodos';
import { migrar } from '../src/modelo/migrar';
import { limparMinha } from '../src/modelo/validacao';
import type { Item, Peca, Ponto, Pronta, Versao } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { colecaoDe } from '../src/prontas';

/** Uma planta do aplicativo com as decorações prontas dela. */
function preparar(id: string) {
  const p = plantaIncluida(id);
  const { prontas, estilos, circuitos } = colecaoDe(id, p);
  const feitas = prontas.filter((d) => d.estilo !== 'vazio');
  const faixaEm =
    (itens: Item[]) =>
    (i: Peca): [number, number] => {
      const z = base(i, itens, p.fixos);
      return [z, z + (i.h || T[i.t]!.h)];
    };
  const daCasa = Object.keys(estilos).filter((s) =>
    p.comodos.every((c) => feitas.some((d) => d.comodo === c.id && d.estilo === s)),
  );
  const casaDe = (estilo: string) =>
    juntar(Object.fromEntries(feitas.filter((d) => d.estilo === estilo && !d.layout).map((d) => [d.comodo, d]))).casa;
  return { p, G: derivar(p), prontas, estilos, circuitos, feitas, faixaEm, daCasa, casaDe };
}
type Preparada = ReturnType<typeof preparar>;
const comSacada = preparar('apartamento-com-sacada');
const terreo = preparar('apartamento-terreo');
const semSacada = preparar('apartamento-sem-varanda');

/** Pontos do cômodo onde uma pessoa de 50 cm de largura chega andando a partir da primeira porta. */
function alcancaveis({ p, G, faixaEm }: Preparada, d: Pronta): Ponto[] {
  const areas = G.comodos.find((c) => c.id === d.comodo)!.areas;
  const faixa = faixaEm(d.itens);
  const obstaculos = [...d.itens, ...p.fixos]
    .filter((i) => {
      const t = T[i.t]!;
      const [z, topo] = faixa(i);
      const emCima = /[pxc]/.test(t.f) && i.t !== 'gabg'; // na parede, no teto ou sobre um móvel
      return ['moveis', 'fixo'].includes(t.mod) && !emCima && z < 150 && topo > 5;
    })
    .map((i) => poly(i));
  obstaculos.push(...G.blocos.map((b) => b.poly));
  const dentro = (x: number, y: number) => areas.some((a) => x >= a.x && x <= a.x + a.l && y >= a.y && y <= a.y + a.p);
  const cabe = (x: number, y: number) => {
    const corpo = Array.from({ length: 8 }, (_, k): Ponto => {
      const a = ((k + 0.5) * Math.PI) / 4;
      return [x + 25 * Math.cos(a), y + 25 * Math.sin(a)];
    });
    return dentro(x, y) && corpo.every((q) => G.em(...q, 1)?.id === d.comodo) && !obstaculos.some((o) => hit(corpo, o));
  };
  const porta = G.vaos.find((v) => {
    if (v.ab.tipo !== 'porta') return false;
    return [1, -1].some((s) => G.em(v.c[0] + v.n[0] * s * 30, v.c[1] + v.n[1] * s * 30)?.id === d.comodo);
  })!;
  const perto = (x: number, y: number) => Math.hypot(x - porta.c[0], y - porta.c[1]) < 50;
  const vistos = new Map<string, Ponto>();
  const fila: Ponto[] = [];
  const entrar = (x: number, y: number) => {
    if (vistos.has(`${x},${y}`) || !cabe(x, y)) return;
    vistos.set(`${x},${y}`, [x, y]);
    fila.push([x, y]);
  };
  for (const a of areas)
    for (let x = Math.ceil(a.x / 5) * 5; x < a.x + a.l; x += 5)
      for (let y = Math.ceil(a.y / 5) * 5; y < a.y + a.p; y += 5) if (perto(x, y)) entrar(x, y);
  for (let q = fila.pop(); q; q = fila.pop())
    for (const [dx, dy] of [
      [5, 0],
      [-5, 0],
      [0, 5],
      [0, -5],
    ] as Ponto[])
      entrar(q[0] + dx, q[1] + dy);
  return [...vistos.values()];
}

// os quatro primeiros são da casa toda, feitos antes da conferência de passagem
const primeiros = ['industrial', 'japandi', 'retro-60', 'tropical'];
describe.each([
  ['com sacada', comSacada, 10],
  ['térreo', terreo, 10],
  ['sem sacada', semSacada, 10],
] as const)('decorações que vêm no aplicativo, %s', (_, casa, minimo) => {
  const { p, G, prontas, circuitos, feitas, faixaEm, daCasa, casaDe } = casa;
  test(`cada cômodo tem pelo menos ${minimo}, com nomes diferentes`, () => {
    for (const c of p.comodos) {
      const nomes = feitas.filter((d) => d.comodo === c.id).map(nomeDe);
      expect(nomes.length, c.nome).toBeGreaterThanOrEqual(minimo);
      expect(new Set(nomes).size, c.nome).toBe(nomes.length);
    }
    expect(new Set(prontas.map((d) => d.id)).size).toBe(prontas.length);
  });
  test.each(feitas.map((d): [string, Pronta] => [d.id, d]))('%s cabe, fica no cômodo e tem tomada e luz', (_, d) => {
    expect(conferir(G, d.itens, faixaEm(d.itens))).toEqual([]);
    expect(conferirEletrica(G, d.itens, circuitos)).toEqual([]);
    const ids = new Set(d.itens.map((i) => i.id));
    expect(ids.size).toBe(d.itens.length);
    const { areas } = p.comodos.find((c) => c.id === d.comodo)!;
    for (const i of d.itens) {
      for (const c of i.cmd ?? []) expect(ids).toContain(c);
      if (i.ci) expect(circuitos.map((c) => c.id)).toContain(i.ci);
      if (ehInterruptor(i)) continue; // pode ficar do lado de fora da porta
      for (const [x, y] of poly(i))
        expect(
          areas.some((a) => x > a.x - 3 && x < a.x + a.l + 3 && y > a.y - 3 && y < a.y + a.p + 3),
          i.n,
        ).toBe(true);
    }
  });
  test.each(daCasa)('o estilo %s vale para a casa toda', (s) => {
    const { itens } = casaDe(s);
    expect(conferir(G, itens, faixaEm(itens))).toEqual([]);
    expect(conferirEletrica(G, itens, circuitos)).toEqual([]);
  });
  const quartos = feitas.filter(
    (d) => ['q1', 'q2', 'suite'].includes(d.comodo) && (d.layout || !primeiros.includes(d.estilo)),
  );
  test.each(quartos.map((d): [string, Pronta] => [d.id, d]))('%s deixa chegar à cadeira e à cama', (_, d) => {
    const L = alcancaveis(casa, d);
    expect(L.length).toBeGreaterThan(0);
    for (const i of d.itens) {
      const cama = ['bed', 'single', 'cbai', 'palet'].includes(i.t);
      if (i.t !== 'officeh' && !cama) continue;
      const alcance = cama ? Math.max(i.w, i.d) / 2 + 30 : 45;
      expect(
        L.some(([x, y]) => Math.hypot(x - i.x, y - i.y) < alcance),
        i.n,
      ).toBe(true);
    }
  });
});

test('as três plantas têm os mesmos estilos, com todos os cômodos, menos hardware e teclados mecânicos', () => {
  for (const { estilos, daCasa } of [comSacada, terreo, semSacada]) {
    expect(Object.keys(estilos).sort()).toEqual(Object.keys(comSacada.estilos).sort());
    expect(Object.keys(estilos).filter((s) => s !== 'vazio' && !daCasa.includes(s))).toEqual(['hardware', 'teclados']);
    expect(daCasa).toHaveLength(19);
  }
});
test('o térreo usa as decorações dos cômodos iguais aos do apartamento com sacada', () => {
  const ids = (c: Preparada) => c.feitas.filter((d) => d.comodo === 'q2').map((d) => d.id);
  expect(ids(terreo)).toEqual(ids(comSacada));
  const sala = (c: Preparada) => c.feitas.find((d) => d.id === 'sala/japandi')!.itens.map((i) => [i.t, i.x, i.y]);
  expect(sala(terreo)).not.toEqual(sala(comSacada));
  expect(terreo.feitas.some((d) => d.comodo === 'var')).toBe(false);
});

// móveis soltos no meio da sala não podem fechar o caminho
const salas = (casa: Preparada, destinos: [string, number, number][]) =>
  casa.feitas
    .filter((d) => d.comodo === 'sala')
    .map((d) => [`${casa.p.nome}, ${d.nome}`, casa, d, destinos] as [string, Preparada, Pronta, typeof destinos]);
test.each([
  ...salas(terreo, [
    ['cozinha', 419, 100],
    ['circulação', 60, 245],
    ['porta de vidro', -110, 150],
  ]),
  ...salas(semSacada, [
    ['cozinha', 20, 165],
    ['circulação', 215, 175],
  ]),
])('sala, %s: da entrada se chega a todas as passagens', (_, casa, d, destinos) => {
  const L = alcancaveis(casa, d);
  for (const [nome, x, y] of destinos)
    expect(
      L.some((q) => Math.hypot(q[0] - x, q[1] - y) < 40),
      nome,
    ).toBe(true);
});

describe('layouts, o mesmo estilo com outro arranjo', () => {
  const { p, G, prontas, feitas, faixaEm } = comSacada;
  const layouts = feitas.filter((d) => d.layout);
  test('ficam junto de uma decoração sem layout, com as mesmas cores', () => {
    expect(layouts.length).toBeGreaterThan(0);
    for (const d of layouts) {
      const primeiro = prontas.find((q) => q.id === `${d.comodo}/${d.estilo}`)!;
      expect(prontas.indexOf(primeiro)).toBeLessThan(prontas.indexOf(d));
      expect([d.nome, d.piso, d.acab]).toEqual([primeiro.nome, primeiro.piso, primeiro.acab]);
      if (d.com) expect(prontas.map((q) => q.id)).toContain(d.com);
    }
  });
  const daSala = layouts.filter((d) => d.comodo === 'sala').map((d): [string, Pronta] => [d.layout!, d]);
  test.each(daSala)('sala, %s: dá para passar, a TV fica no meio do sofá e o sofá tem três lugares', (_, d) => {
    const L = alcancaveis(comSacada, d);
    for (const [x, y] of [
      [419, 100],
      [60, 245],
      [25, 185],
    ] as Ponto[])
      expect(L.some((q) => Math.hypot(q[0] - x, q[1] - y) < 40)).toBe(true);
    const um = (t: string) => d.itens.find((i) => i.t === t)!;
    expect(um('tvp').x).toBe(um('sofa3').x);
  });
  test('qualquer combinação de layouts cabe na casa', () => {
    const opcoes = (c: string) => feitas.filter((d) => d.comodo === c && d.estilo === 'industrial');
    for (const sala of opcoes('sala'))
      for (const coz of opcoes('coz')) {
        const partes = Object.fromEntries(p.comodos.map((c) => [c.id, opcoes(c.id)[0]!]));
        const { itens } = juntar({ ...partes, sala, coz }).casa;
        expect(conferir(G, itens, faixaEm(itens))).toEqual([]);
      }
  });
  test('as cenas só citam luminárias da própria decoração, com um brilho por spot', () => {
    for (const d of feitas)
      for (const c of d.cenas ?? [])
        for (const [id, v] of Object.entries(c.luz)) {
          const i = d.itens.find((q) => q.id === id);
          expect(T[i?.t ?? '']?.mod, `${d.id}, ${c.n}, ${id}`).toBe('luz');
          if (Array.isArray(v)) expect(v).toHaveLength(i!.s!);
        }
  });
  test('a cópia da pessoa guarda as cenas', () => {
    const d = layouts.find((q) => q.cenas)!;
    expect(limparMinha({ ...d, planta: 'x' })!.cenas).toEqual(d.cenas);
  });
  test('a cena de luz não conta como mudança', () => {
    const d = layouts[0]!;
    const itens = d.itens.map((i) => ({ ...i, br: 0.3, off: true }));
    expect(assinatura({ ...d, itens })).toBe(assinatura(d));
  });
});

describe('versões antigas, da casa toda', () => {
  const { G, prontas, circuitos, casaDe } = comSacada;
  const casa = () => ({ G, prontas });
  const antiga = (estilo: string): Versao => {
    const { piso, acab, itens } = casaDe(estilo);
    return { nome: 'Minha casa', ord: 1, planta: 'x', piso, acab, itens, circuitos };
  };
  test('a que é igual a um estilo pronto vira só a escolha dele', () => {
    const v = antiga('japandi');
    const r = migrar([['v', v]], 'v', casa);
    expect(r.decoracoes).toEqual({});
    expect(r.montagens['x']!.comodos['q2']).toBe('q2/japandi');
  });
  test('o que foi mudado fica guardado, e só no cômodo mudado', () => {
    const v = antiga('industrial');
    const sofa = v.itens.find((i) => i.t === 'sofabed')!;
    sofa.y -= 5;
    const r = migrar([['v', v]], 'v', casa);
    const { comodos } = r.montagens['x']!;
    expect(comodos['suite']).toBe('suite/industrial');
    expect(r.decoracoes[comodos['q2']!]).toMatchObject({ nome: 'Minha casa', comodo: 'q2', planta: 'x' });
    expect(Object.values(r.decoracoes).map((d) => d.comodo)).toEqual(['q2']);
  });
  test('a sapateira virada para a parede, dos estilos antigos, não conta como mudança', () => {
    const v = antiga('industrial');
    v.itens.find((i) => i.t === 'shoe')!.r = 0;
    expect(migrar([['v', v]], 'v', casa).decoracoes).toEqual({});
  });
  test('dividir e juntar não perde nada', () => {
    const v = antiga('tropical');
    const { casa: volta } = juntar(repartir(G, v));
    expect(volta.itens.map((i) => i.id).sort()).toEqual(v.itens.map((i) => i.id).sort());
    const partes = repartir(G, v);
    for (const [c, parte] of Object.entries(partes))
      if (c) expect(assinatura(repartir(G, { ...v, ...juntar({ [c]: parte }).casa })[c]!)).toBe(assinatura(parte));
  });
});
