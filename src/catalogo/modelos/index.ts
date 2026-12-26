import { bancada } from './bancada';
import { cafe } from './cafe';
import { cinema } from './cinema';
import { colecoes } from './colecoes';
import { composicoes } from './composicoes';
import { computador } from './computador';
import { eletrica } from './eletrica';
import { estilos } from './estilos';
import { extras } from './extras';
import { fixos } from './fixos';
import { luminarias } from './luminarias';
import { marcenaria } from './marcenaria';
import { moveis } from './moveis';
import { musica } from './musica';
import { pessoa } from './pessoa';
import type { Modelo } from './pincel';
import { robo } from './robo';
import { retrogamer } from './retrogamer';

/** Modelo 3D de cada tipo do catálogo. */
export const M: Record<string, Modelo> = {
  ...moveis,
  ...marcenaria,
  ...computador,
  ...retrogamer,
  ...cafe,
  ...musica,
  ...cinema,
  ...extras,
  ...robo,
  ...colecoes,
  ...composicoes,
  ...bancada,
  ...pessoa,
  ...estilos,
  ...luminarias,
  ...eletrica,
  ...fixos,
};
export { spots, type Modelo, type Pincel } from './pincel';
