/** Imagens dos quadros. O arquivo fica em arte/, com o mesmo id, e a origem em arte/README.md. */
export interface Obra {
  id: string;
  nome: string;
  /** largura dividida pela altura */
  prop: number;
}
export const OBRAS: Obra[] = [
  { id: 'cunha-vermelha', nome: 'Cunha vermelha', prop: 4 / 3 },
  { id: 'energia', nome: 'Energia', prop: 2 / 3 },
  { id: 'trabalho', nome: 'Trabalho', prop: 3 / 4 },
  { id: 'cosmos', nome: 'Cosmos', prop: 1 },
  { id: 'trem', nome: 'Avante', prop: 2 },
  { id: 'formas', nome: 'Formas', prop: 2 / 3 },
  { id: 'nave', nome: 'Nave', prop: 1 },
  { id: 'codigo', nome: 'Olá, mundo', prop: 3 / 2 },
  { id: 'cafe', nome: 'Espresso', prop: 3 / 4 },
  { id: 'atomo', nome: 'Átomo', prop: 3 / 4 },
  { id: 'arcos', nome: 'Arcos', prop: 3 / 4 },
  { id: 'folhagem', nome: 'Folhagem', prop: 3 / 4 },
];
/** O atlas é uma textura só, dividida em casas quadradas. */
export const COLUNAS = 4;
export const LINHAS = 4;

/** Parte do atlas [u0, v0, u1, v1] que preenche um quadro com esta proporção, sem esticar a imagem. */
export function recorteDaObra(id: string | undefined, prop: number): [number, number, number, number] {
  const k = Math.max(
    0,
    OBRAS.findIndex((o) => o.id === id),
  );
  const p = OBRAS[k]!.prop;
  // sobra lateral quando o quadro é mais estreito que a imagem, ou em cima e embaixo quando é mais largo
  const x = 0.5 - 0.5 * Math.min(1, prop / p) + 0.004;
  const y = 0.5 - 0.5 * Math.min(1, p / prop) + 0.004;
  const c = k % COLUNAS;
  const l = Math.floor(k / COLUNAS);
  return [(c + x) / COLUNAS, (l + y) / LINHAS, (c + 1 - x) / COLUNAS, (l + 1 - y) / LINHAS];
}
