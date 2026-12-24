import type { Item, Peca, Ponto3 } from '../../modelo/tipos';

/** Ferramentas de desenho de um modelo. A origem é o centro da peça no piso, e a frente é +y. */
export interface Pincel {
  /** caixa: x0, x1, y0, y1, z0, z1, cor e material (0 liso, 3 cimento, 4 aceso, -1 granito) */
  cx(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    cor: string,
    material?: number,
    topo?: string | null,
  ): void;
  /** cilindro ou cone: centro, z0, z1, raio embaixo, raio em cima, cor, material, achatamento e lados */
  ci(
    x: number,
    y: number,
    z0: number,
    z1: number,
    r0: number,
    r1: number,
    cor: string,
    material?: number,
    achatamento?: number,
    lados?: number,
  ): void;
  /** vidro vertical */
  vd(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void;
  /** imagem de um quadro, virada para a frente */
  im(x0: number, x1: number, y: number, z0: number, z1: number, obra: string | undefined): void;
  /** face de quatro pontos com normal n */
  qd(a: Ponto3, b: Ponto3, c: Ponto3, d: Ponto3, n: Ponto3, cor: string, brilho?: number): void;
}
/** w e d são metade da largura e da profundidade; h é a altura inteira. */
export type Modelo = (b: Pincel, w: number, d: number, h: number, c: string, i: Item | Peca) => void;

/** Posição de cada spot ao longo do trilho. */
export const spots = (i: Pick<Item, 'w' | 's'>): number[] => {
  const n = Math.max(1, Math.min(20, i.s || 1));
  return Array.from({ length: n }, (_, k) => -i.w / 2 + (i.w * (k + 0.5)) / n);
};
