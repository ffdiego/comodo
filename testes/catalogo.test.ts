import { expect, test } from 'vitest';
import { COLUNAS } from '../src/catalogo/obras';
import { CLASSES, M, OBRAS, T, recorteDaObra } from '../src/catalogo';
import type { Pincel } from '../src/catalogo/modelos';
import { criar } from '../src/acoes/criar';

test('toda peça tem modelo 3D, com números válidos e dentro das medidas', () => {
  for (const [t, q] of Object.entries(T)) {
    expect(M[t], t).toBeDefined();
    if (q.mod === 'moveis') expect(CLASSES).toContain(q.cl);
    let topo = 0;
    const ver = (...n: unknown[]) => {
      for (const v of n) if (typeof v === 'number') expect(Number.isFinite(v), t).toBe(true);
    };
    const b: Pincel = {
      cx: (...a) => {
        ver(...a);
        topo = Math.max(topo, a[5]);
      },
      ci: (...a) => ver(...a),
      vd: (...a) => ver(...a),
      qd: () => {},
      im: (...a) => ver(...a),
    };
    M[t]!(b, q.w / 2, q.d / 2, q.h, '#ffffff', criar(t));
    if (q.cl === 'Computador') expect(topo, t).toBeLessThanOrEqual(q.h + 0.5);
  }
});
test('toda obra tem arquivo, e todo quadro aponta para uma obra', () => {
  const arquivos = Object.keys(import.meta.glob('../arte/*')).map((f) => f.split('/').pop()!.split('.')[0]);
  for (const o of OBRAS) expect(arquivos).toContain(o.id);
  for (const q of Object.values(T)) if (q.o?.arte) expect(OBRAS.map((o) => o.id)).toContain(q.o.arte);
});
test('o recorte fica dentro da casa da obra no atlas', () => {
  for (const [k, o] of OBRAS.entries())
    for (const p of [0.3, 1, 3]) {
      const [a, b, c, d] = recorteDaObra(o.id, p);
      expect(a).toBeGreaterThanOrEqual((k % COLUNAS) / COLUNAS);
      expect(c).toBeLessThanOrEqual(((k % COLUNAS) + 1) / COLUNAS);
      expect(b).toBeLessThan(d);
      expect(a).toBeLessThan(c);
    }
});
