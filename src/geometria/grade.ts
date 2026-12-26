/** Barra da grade do guarda-corpo, em cm. */
export const BARRA = 3;
/** De barra a barra, no máximo: o vão livre fica em 11 cm, o limite da norma de guarda-corpos (NBR 14718). */
const PASSO_BARRA = 11 + BARRA;

/** Centro de cada barra em pé de um guarda-corpo, medido do meio dele. */
export function barrasDaGrade(largura: number): number[] {
  const util = Math.max(0, largura - BARRA);
  const n = Math.max(1, Math.ceil(util / PASSO_BARRA));
  return Array.from({ length: n + 1 }, (_, k) => -util / 2 + (util * k) / n);
}
