import { describe, expect, test } from 'vitest';
import { ROBOS, roboDe } from '../src/catalogo';
import { criar } from '../src/acoes/criar';
import { derivar, hit, limpar, lugarDaBase, poly } from '../src/geometria';
import type { Item } from '../src/modelo/tipos';
import { juntar } from '../src/modelo/comodos';
import { plantaIncluida } from '../src/plantas';
import { colecaoDe } from '../src/prontas';
import { itensDoEstilo } from './exemplo';

const G = derivar(plantaIncluida('apartamento-com-sacada'));
const doca = criar('robo', { x: 470, y: 23 });
const s40c = roboDe('s40c');
const slim = roboDe('slim');
const rodar = (itens: Item[], robo = s40c, de = doca, g = G) => limpar(g, [...itens, de], de, robo);
const comodo = (R: ReturnType<typeof limpar>, id: string) => R.comodos.find((c) => c.id === id)!;

describe('robô aspirador', () => {
  test('na casa vazia chega a todos os cômodos, menos à varanda, e limpa quase tudo', () => {
    const R = rodar([]);
    expect(R.sai).toBe(true);
    expect(R.comodos.map((c) => c.id)).not.toContain('var');
    for (const c of R.comodos) expect(c.limpo / c.livre, c.nome).toBeGreaterThan(0.75);
    expect(R.limpo).toBeLessThan(G.comodos.reduce((s, c) => s + c.area, 0));
    expect(R.minutos[0]).toBeLessThan(R.minutos[1]);
  });
  test('porta fechada deixa o cômodo de fora', () => {
    const p = plantaIncluida('apartamento-com-sacada');
    p.aberturas.find((a) => a.id === 'p3')!.fechada = true;
    const R = rodar([], s40c, doca, derivar(p));
    expect(comodo(R, 'q2').limpo).toBe(0);
    expect(comodo(R, 'suite').limpo).toBeGreaterThan(5);
  });
  test('o robô baixo entra embaixo do sofá de pé de 10 cm, e o de torre não', () => {
    const sofa = criar('sofa', { x: 200, y: 200 });
    const [alto, baixo] = [rodar([sofa]), rodar([sofa], slim)];
    expect(alto.baixos.map((b) => b.id)).toEqual([sofa.id]);
    expect(baixo.baixos).toEqual([]);
    expect(baixo.limpo - alto.limpo).toBeGreaterThan(1);
  });
  test('passa entre móveis com 40 cm livres, e não com 30', () => {
    // dois armários fecham a circulação, com um vão entre eles
    const fecha = (vao: number) => {
      const w = (120 - vao) / 2;
      return [criar('cabs', { x: w / 2, y: 283, w, d: 20 }), criar('cabs', { x: 120 - w / 2, y: 283, w, d: 20 })];
    };
    expect(comodo(rodar(fecha(40)), 'suite').limpo).toBeGreaterThan(5);
    expect(comodo(rodar(fecha(30)), 'suite').limpo).toBe(0);
  });
  test('tapete não atrapalha, e base virada para a parede prende o robô', () => {
    expect(rodar([criar('rug', { x: 200, y: 130 })]).limpo).toBeCloseTo(rodar([]).limpo, 1);
    expect(rodar([], s40c, { ...doca, r: 180 }).sai).toBe(false);
  });
  test('sem mapa demora mais, e em todo modelo a casa mobiliada continua limpa', () => {
    for (const r of ROBOS) {
      const R = rodar(itensDoEstilo('industrial'), r);
      expect(R.limpo / R.livre, r.nome).toBeGreaterThan(0.85);
      expect(R.minutos[0] > 60, r.nome).toBe(!r.mapa);
    }
  });
});

describe('lugar sugerido para a base', () => {
  test('nas três plantas há um lugar de onde o robô limpa quase todo o piso livre', { timeout: 60000 }, () => {
    for (const id of ['apartamento-com-sacada', 'apartamento-sem-varanda', 'apartamento-terreo']) {
      const p = plantaIncluida(id);
      const g = derivar(p);
      const { prontas, estilos } = colecaoDe(id, p);
      for (const s of ['industrial', 'minimalista', 'vazio']) {
        expect(estilos[s]).toBeDefined();
        const L = prontas.filter((d) => d.estilo === s);
        if (L.length < p.comodos.length) continue;
        const { itens } = juntar(Object.fromEntries(L.map((d) => [d.comodo, d]))).casa;
        const i = lugarDaBase(g, itens, criar('robo'), s40c);
        expect(i, `${id} ${s}`).not.toBeNull();
        const R = limpar(g, [...itens, i!], i!, s40c);
        expect(R.limpo / R.livre, `${id} ${s}`).toBeGreaterThan(0.6);
      }
    }
  });
  test('a base não atrapalha nenhuma porta', () => {
    const itens = itensDoEstilo('industrial');
    const i = lugarDaBase(G, itens, criar('robo'), s40c)!;
    for (const v of G.vaos) if (v.porta) expect(hit(poly(i), v.porta.arco), v.ab.nome).toBe(false);
  });
});
