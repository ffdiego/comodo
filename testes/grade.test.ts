import { expect, test } from 'vitest';
import { BARRA, barrasDaGrade } from '../src/geometria';

test('a grade vai de ponta a ponta, com vãos iguais de até 11 cm', () => {
  for (const largura of [40, 100, 195, 320]) {
    const b = barrasDaGrade(largura);
    expect(b[0]! - BARRA / 2).toBeCloseTo(-largura / 2);
    expect(b.at(-1)! + BARRA / 2).toBeCloseTo(largura / 2);
    for (let k = 1; k < b.length; k++) {
      expect(b[k]! - b[k - 1]!).toBeCloseTo(b[1]! - b[0]!);
      expect(b[k]! - b[k - 1]! - BARRA).toBeLessThanOrEqual(11.001);
    }
  }
});
