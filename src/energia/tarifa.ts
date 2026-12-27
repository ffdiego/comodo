/**
 * Preço do kWh com impostos. Base: Energisa MS, B1 residencial, R$ 0,9866 sem impostos desde abril de 2026.
 * Os impostos vêm de contas de 2026 da mesma distribuidora: ICMS de 17% e uns 5,4% de PIS e Cofins, por dentro.
 */
export const IMPOSTOS = 1 / (1 - 0.17) / (1 - 0.054);
export const TARIFA = Math.round(0.9866 * IMPOSTOS * 100) / 100;
/** Bandeiras de 2026: o que cada kWh paga a mais, sem impostos. */
export const BANDEIRAS: [string, number][] = [
  ['Verde', 0],
  ['Amarela', 0.01885],
  ['Vermelha 1', 0.04463],
  ['Vermelha 2', 0.07877],
];
