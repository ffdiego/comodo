import type { Caixa, Ponto3 } from '../modelo/tipos';

/** Lado do mapa de sombra, em pontos. */
export const LADO_SOMBRA = 2048;
/** Meia distância que o mapa alcança na direção do sol, em cm: cabem os prédios em volta. */
const FUNDO = 8000;

/** Matriz em colunas que olha a casa a partir do sol. `s` aponta para o sol. */
export function matrizDoSol(caixa: Caixa, H: number, s: Ponto3): Float32Array {
  const c: Ponto3 = [(caixa[0] + caixa[2]) / 2, (caixa[1] + caixa[3]) / 2, H / 2];
  const r = Math.hypot(caixa[2] - caixa[0], caixa[3] - caixa[1], H) / 2 + 30;
  const q = Math.hypot(s[0], s[1]);
  const R: Ponto3 = q > 1e-4 ? [-s[1] / q, s[0] / q, 0] : [1, 0, 0];
  const U: Ponto3 = [s[1] * R[2] - s[2] * R[1], s[2] * R[0] - s[0] * R[2], s[0] * R[1] - s[1] * R[0]];
  const m = new Float32Array(16);
  [R.map((v) => v / r), U.map((v) => v / r), s.map((v) => -v / FUNDO)].forEach((k, j) => {
    for (let i = 0; i < 3; i++) m[i * 4 + j] = k[i]!;
    m[12 + j] = -(k[0]! * c[0] + k[1]! * c[1] + k[2]! * c[2]);
  });
  m[15] = 1;
  return m;
}
/** Só as posições, no mesmo formato dos vértices da malha, das caixas que fazem sombra e não aparecem. */
export function caixasDeSombra(
  L: { x: number; y: number; l: number; p: number; z?: number; h?: number }[],
  topo: number,
): number[] {
  const V: number[] = [];
  for (const { x, y, l, p, z = -14, h: alto = topo } of L) {
    const q = (a: Ponto3, b: Ponto3, c: Ponto3, d: Ponto3) => {
      for (const v of [a, b, c, a, c, d]) V.push(...v, 0, 0, 0, 0, 0, 0, 0, 0);
    };
    const [X, Y] = [x + l, y + p];
    for (const h of [z, alto]) q([x, y, h], [X, y, h], [X, Y, h], [x, Y, h]);
    q([x, y, z], [X, y, z], [X, y, alto], [x, y, alto]);
    q([x, Y, z], [X, Y, z], [X, Y, alto], [x, Y, alto]);
    q([x, y, z], [x, Y, z], [x, Y, alto], [x, y, alto]);
    q([X, y, z], [X, Y, z], [X, Y, alto], [X, y, alto]);
  }
  return V;
}
