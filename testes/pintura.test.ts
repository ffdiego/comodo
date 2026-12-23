import { describe, expect, test } from 'vitest';
import { CameraIsometrica } from '../src/cena/camera';
import { construir, type EstadoCena } from '../src/cena/malha';
import { pintarFace, tintaDaFace } from '../src/catalogo';
import { derivar, facePerto, faces, isolar } from '../src/geometria';
import { limparDecoracao } from '../src/modelo/validacao';
import { plantaIncluida } from '../src/plantas';

const planta = plantaIncluida('apartamento-com-sacada');
const G = derivar(planta);
const comodosDe = (dono: string) => new Set(faces(G).flatMap((f) => (f.dono === dono ? [f.comodo] : [])));

describe('lados das paredes', () => {
  test('uma parede comprida é dividida entre os cômodos que ela separa', () => {
    expect([...comodosDe('i1')].sort()).toEqual(expect.arrayContaining(['bc', 'bs', 'circ', 'sala', 'suite', 'var']));
  });
  test('a parede da TV dá para a sala de um lado e para fora do outro', () => {
    expect([...comodosDe('n2')].sort()).toEqual(['', 'sala']);
  });
  test('todo cômodo tem faces, e elas ficam na borda dele', () => {
    for (const c of G.comodos) {
      const F = faces(G).filter((f) => f.comodo === c.id);
      expect(F.length, c.nome).toBeGreaterThan(2);
      for (const f of F) {
        const [x, y] = [(f.a[0] + f.b[0]) / 2 + f.n[0] * 6, (f.a[1] + f.b[1]) / 2 + f.n[1] * 6];
        expect(G.em(x, y, 12)?.id, `${c.nome} ${f.dono}`).toBeDefined();
      }
    }
  });
  test('na planta, vale o lado de onde se clica', () => {
    // parede entre a suíte e o banheiro dela, centro em x = -135
    expect(facePerto(G, -138, 450, 45)).toMatchObject({ dono: 'i2', comodo: 'suite' });
    expect(facePerto(G, -132, 450, 45)).toMatchObject({ dono: 'i2', comodo: 'bs' });
    expect(facePerto(G, 200, 130, 45)).toBeNull();
  });
  test('isolar um cômodo não muda a quem pertence cada lado', () => {
    const v = isolar(G, [], 'suite');
    expect(faces(v.G).some((f) => f.comodo === 'bs')).toBe(true);
  });
});

describe('tintas', () => {
  test('pintar um lado não muda o outro', () => {
    const acab: Record<string, string> = {};
    pintarFace(acab, 'i2', 'suite', '#3e5548');
    expect(tintaDaFace(acab, 'i2', 'suite')).toBe('#3e5548');
    expect(tintaDaFace(acab, 'i2', 'bs')).toBe('');
    pintarFace(acab, 'i2', 'suite', '');
    expect(acab).toEqual({});
  });
  test('pintura antiga, da parede inteira, vale nos dois lados até um deles mudar', () => {
    const acab: Record<string, string> = { n2: 'k' };
    expect(tintaDaFace(acab, 'n2', 'sala')).toBe('k');
    pintarFace(acab, 'n2', 'sala', '');
    expect(tintaDaFace(acab, 'n2', 'sala')).toBe('');
    expect(tintaDaFace(acab, 'n2', '')).toBe('k');
  });
  test('a pintura por lado sobrevive à leitura do que foi salvo', () => {
    const acab = { n2: 'k', 'i2@suite': '#3e5548', 'l1@': 'k' };
    expect(limparDecoracao({ acab, itens: [] }).acab).toEqual(acab);
  });
});

test('a cena só oferece para pintar a parte da parede que aparece', () => {
  const c = new CameraIsometrica();
  const E: EstadoCena = { G, itens: [], noite: false, piso: 'c', paredes: 'cortadas' };
  const m = construir(E, { NL: 36, NB: 40 }, (x, y) => c.longe(x, y));
  expect(m.faces.some((f) => f.z1 === 42)).toBe(true);
  expect(m.faces.some((f) => f.z1 === 250)).toBe(true);
  const dentro = construir({ ...E, paredes: 'dentro' }, { NL: 36, NB: 40 }, () => true);
  expect(dentro.faces.every((f) => f.z1 > 42)).toBe(true);
});
