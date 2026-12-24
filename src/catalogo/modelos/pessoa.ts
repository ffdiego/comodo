import type { Modelo, Pincel } from './pincel';

// boneco de maquete: sem rosto, cabelo nem estampa, em três tons de barro claro
const PELE = '#e6ddcf';
const CAMISA = '#d8cebe';
const CALCA = '#c3b8a7';
const TENIS = '#aea393';

/** Do quadril para cima. z = altura do quadril. */
function tronco(b: Pincel, z: number): void {
  b.ci(0, 0, z, z + 20, 13, 14, CAMISA, 0, 0.66);
  b.ci(0, 0, z + 20, z + 46, 14, 19, CAMISA, 0, 0.56);
  b.ci(0, 0, z + 46, z + 52, 19, 7, CAMISA, 0, 0.56);
  b.ci(0, 0, z + 50, z + 58, 5, 5, PELE);
  // cabeça lisa, arredondada em cima e no queixo
  b.ci(0, 1, z + 57, z + 62, 5.5, 8.6, PELE, 0, 1.1);
  b.ci(0, 1, z + 62, z + 71, 8.6, 9.2, PELE, 0, 1.1);
  b.ci(0, 1, z + 71, z + 76, 9.2, 7, PELE, 0, 1.1);
  b.ci(0, 1, z + 76, z + 79, 7, 3, PELE, 0, 1.1);
}

/** Alguém de 1,75 m, para dar escala. Não é peça do catálogo. */
export const pessoa: Record<string, Modelo> = {
  pessoa: (b, w, d, h) => {
    const q = h - 79;
    for (const s of [-1, 1]) {
      b.cx(s * 7.5 - 5, s * 7.5 + 5, -7, 15, 0, 7, TENIS);
      b.ci(s * 7.5, 0, 6, q * 0.5, 5.2, 6, CALCA);
      b.ci(s * 7.5, 0, q * 0.5, q + 2, 6, 7.6, CALCA);
      b.ci(s * 21, 0, q + 26, q + 48, 4.6, 5.4, CAMISA);
      b.ci(s * 21.5, 1, q + 3, q + 27, 3.6, 4, PELE);
      b.ci(s * 21.5, 2, q - 5, q + 4, 3.4, 4, PELE);
    }
    tronco(b, q);
  },
  sentada: (b, w, d, h, c, i) => {
    const z = i.z ?? 45; // do assento até o chão
    for (const s of [-1, 1]) {
      b.cx(s * 8 - 7, s * 8 + 7, -9, 38, 0, 13, CALCA);
      b.ci(s * 8, 34, 6 - z, 6, 5, 6.4, CALCA);
      b.cx(s * 8 - 5, s * 8 + 5, 28, 49, -z, 7 - z, TENIS);
      b.ci(s * 20.5, 0, 28, 49, 4.8, 5.4, CAMISA);
      b.cx(s * 19 - 3.6, s * 19 + 3.6, -2, 30, 22, 29, PELE);
    }
    tronco(b, 4);
  },
};
