import type { Construcao, MaterialParede, TipoVidro } from '../modelo/tipos';

/** u: transmitância, W/m²K. ct: capacidade térmica, kJ/m²K. */
export interface Material {
  n: string;
  u: number;
  ct: number;
}
/**
 * Paredes prontas. Fonte, menos drywall: catálogo de propriedades térmicas de paredes e coberturas, LabEEE/UFSC.
 * O drywall é estimado para duas chapas de 12,5 mm com ar no meio.
 */
export const PAREDES: Record<MaterialParede, Material> = {
  concreto: { n: 'Concreto, 10 cm', u: 4.4, ct: 240 },
  ceramico: { n: 'Bloco cerâmico, 14 cm', u: 1.85, ct: 161 },
  bloco: { n: 'Bloco de concreto, 14 cm', u: 2.69, ct: 272 },
  tijolo: { n: 'Tijolo maciço, 10 cm', u: 3.65, ct: 158 },
  drywall: { n: 'Drywall', u: 1.9, ct: 20 },
};
/** Laje de 10 cm com telha de fibrocimento, do mesmo catálogo. */
export const COBERTURA: Material = { n: 'Laje e telhado', u: 2.06, ct: 233 };
/** Laje entre andares, 10 cm de concreto. */
export const LAJE = { ct: 240, r: 0.057 };

/** g: parte do calor do sol que o vidro deixa entrar. Valores usuais, sem fabricante. */
export const VIDROS: Record<TipoVidro, { n: string; u: number; g: number }> = {
  comum: { n: 'Comum', u: 5.7, g: 0.87 },
  laminado: { n: 'Laminado', u: 5.6, g: 0.78 },
  fume: { n: 'Fumê', u: 5.7, g: 0.65 },
  pelicula: { n: 'Com película de controle solar', u: 5.6, g: 0.45 },
  duplo: { n: 'Duplo', u: 2.8, g: 0.75 },
};
/** Parte do sol que a pintura de fora absorve. */
export const CORES_FORA = {
  clara: { n: 'Clara', a: 0.3 },
  media: { n: 'Média', a: 0.55 },
  escura: { n: 'Escura', a: 0.8 },
};
export const ACIMA = { vizinho: 'Outro apartamento ou andar', cobertura: 'Telhado' };
export const ABAIXO = { vizinho: 'Outro apartamento ou andar', solo: 'Chão' };

/** O que vale enquanto ninguém informa. */
export const SUPOSTA: Required<Construcao> = {
  externas: 'concreto',
  internas: 'concreto',
  cor: 'clara',
  vidro: 'comum',
  acima: 'vizinho',
  abaixo: 'vizinho',
};
export const construcaoDe = (p: { construcao?: Construcao }): Required<Construcao> => ({ ...SUPOSTA, ...p.construcao });
