import { cafe } from './cafe';
import { computador } from './computador';
import { eletrica } from './eletrica';
import { estilos } from './estilos';
import { fixos } from './fixos';
import { luminarias } from './luminarias';
import { marcenaria } from './marcenaria';
import { moveis } from './moveis';
import type { Modelo } from './pincel';
import { retrogamer } from './retrogamer';

/** Modelo 3D de cada tipo do catálogo. */
export const M: Record<string, Modelo> = {
  ...moveis,
  ...marcenaria,
  ...computador,
  ...retrogamer,
  ...cafe,
  ...estilos,
  ...luminarias,
  ...eletrica,
  ...fixos,
};
export { spots, type Modelo, type Pincel } from './pincel';
