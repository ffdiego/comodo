import { describe, expect, test } from 'vitest';
import { cortar, derivar, isolar } from '../src/geometria';
import { escreverPlanta, lerPlanta } from '../src/modelo/arquivo';
import type { Corte } from '../src/modelo/tipos';
import { plantaIncluida } from '../src/plantas';
import { itensDoEstilo } from './exemplo';

const planta = plantaIncluida('apartamento-com-sacada');
const itens = itensDoEstilo('industrial');
const G = derivar(planta);
const sala = G.comodos.find((c) => c.nome === 'Sala')!;
const corte = (x1: number, y1: number, x2: number, y2: number, lado = 1): Corte => ({
  id: 'k',
  nome: 'K',
  x1,
  y1,
  x2,
  y2,
  lado,
});

describe('cômodo isolado', () => {
  const v = isolar(G, itens, sala.id);
  test('só ficam o cômodo e as peças dele', () => {
    expect(v.G.comodos.map((c) => c.id)).toEqual([sala.id]);
    expect(v.itens.some((i) => i.t === 'sofa')).toBe(true);
    expect(v.itens.some((i) => i.t === 'bed')).toBe(false);
    expect(v.itens.length).toBeLessThan(itens.length);
  });
  test('as paredes não passam do cômodo mais que a espessura', () => {
    const c = sala.caixa;
    for (const t of [...v.G.pecas, ...v.G.vaos]) {
      for (const [x, y] of t.poly) {
        expect(x).toBeGreaterThan(c[0] - 25);
        expect(x).toBeLessThan(c[2] + 25);
        expect(y).toBeGreaterThan(c[1] - 25);
        expect(y).toBeLessThan(c[3] + 25);
      }
    }
  });
  test('cada peça aparece em algum cômodo, uma vez só', () => {
    const n = G.comodos.map((c) => isolar(G, itens, c.id).itens.length);
    expect(n.reduce((a, b) => a + b)).toBe(itens.length);
  });
  test('a selecionada não some, e cômodo que não existe mostra tudo', () => {
    const cama = itens.find((i) => i.t === 'bed')!;
    expect(isolar(G, itens, sala.id, cama.id).itens).toContain(cama);
    expect(isolar(G, itens, 'nada').itens).toHaveLength(itens.length);
  });
  test('a casa inteira continua intacta', () => {
    expect(derivar(planta).pecas).toEqual(G.pecas);
  });
});

describe('corte', () => {
  test('em um cômodo: mostra só ele, do corte até o fundo', () => {
    const v = cortar(G, itens, corte(20, 130, 300, 130));
    expect(v.corte!.comodos.map((c) => c.nome)).toEqual(['Sala']);
    expect(v.itens.some((i) => i.t === 'rack')).toBe(true);
    expect(v.itens.every((i) => i.y < 130)).toBe(true);
    expect(v.G.pecas.every((t) => t.poly.every((q) => q[1] < 140))).toBe(true);
  });
  test('o outro lado inverte a direita e a esquerda', () => {
    const a = cortar(G, itens, corte(20, 130, 300, 130));
    const b = cortar(G, itens, corte(20, 130, 300, 130, -1));
    expect(a.corte!.reta.d[0]).toBeCloseTo(1);
    expect(b.corte!.reta.d[0]).toBeCloseTo(-1);
    expect(b.itens.every((i) => i.y > 130)).toBe(true);
  });
  test('atravessando a casa: passa por vários cômodos e corta paredes', () => {
    const v = cortar(G, itens, corte(-380, 450, 530, 450));
    expect(v.corte!.comodos.length).toBeGreaterThan(3);
    expect(v.corte!.paredes.length).toBeGreaterThan(3);
    for (const w of v.corte!.paredes) for (const [a, b] of w.faixas) expect(b).toBeGreaterThan(a);
  });
  test('fora da casa: mostra a fachada inteira', () => {
    const v = cortar(G, itens, corte(-400, 700, 550, 700));
    expect(v.G.comodos).toHaveLength(G.comodos.length);
    expect(v.itens).toHaveLength(itens.length);
  });
  test('inclinado também funciona', () => {
    const v = cortar(G, itens, corte(20, 30, 300, 230));
    expect(Number.isFinite(v.corte!.fim - v.corte!.ini)).toBe(true);
  });
  test('vai e volta no arquivo da planta, e id repetido é recusado', () => {
    const p = { ...planta, cortes: [corte(20, 130, 300, 130)] };
    const r = lerPlanta(escreverPlanta(p));
    expect(r.ok && r.planta.cortes).toEqual(p.cortes);
    expect(lerPlanta(escreverPlanta({ ...p, cortes: [{ ...p.cortes[0]!, id: 'n1' }] })).ok).toBe(false);
  });
});
