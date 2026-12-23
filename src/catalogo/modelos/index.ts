import { computador } from './computador';
import { eletrica } from './eletrica';
import { fixos } from './fixos';
import { luminarias } from './luminarias';
import { marcenaria } from './marcenaria';
import { moveis } from './moveis';
import type { Modelo } from './pincel';

/** Modelo 3D de cada tipo do catálogo. */
export const M: Record<string, Modelo> = {
  ...moveis,
  ...marcenaria,
  ...computador,
  ...luminarias,
  ...eletrica,
  ...fixos,
};
export { spots, type Modelo, type Pincel } from './pincel';
