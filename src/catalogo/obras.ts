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
  { id: 'voluntario', nome: 'Você já se alistou? (1920)', prop: 415 / 616 },
  { id: 'esqui', nome: 'Salto de esqui (1931)', prop: 498 / 346 },
  { id: 'primeiro-de-maio', nome: '1º de Maio (1919)', prop: 481 / 644 },
  { id: 'uni-vos', nome: 'Proletários, uni-vos (1919)', prop: 498 / 314 },
  { id: 'thrash', nome: 'Noite do thrash', prop: 3 / 4 },
  { id: 'volume', nome: 'Volume 11', prop: 1 },
  { id: 'riff', nome: 'Riff', prop: 3 / 4 },
  { id: 'bug', nome: 'O ataque do bug gigante', prop: 2 / 3 },
  { id: 'meia-noite', nome: 'Sessão da meia-noite', prop: 2 / 3 },
  { id: 'rolo', nome: 'Rolo de filme', prop: 1 },
  { id: 'mapa', nome: 'Mapa-múndi', prop: 1000 / 640 },
  { id: 'relevo', nome: 'Relevo', prop: 3 / 4 },
  { id: 'rosa', nome: 'Rosa dos ventos', prop: 1 },
  { id: 'projeto', nome: 'Projeto técnico', prop: 3 / 2 },
  { id: 'placa', nome: 'Placa-mãe', prop: 3 / 4 },
  { id: 'esc', nome: 'Esc', prop: 1 },
  { id: 'heroi', nome: 'Capitão Cafeína', prop: 600 / 840 },
  { id: 'poc', nome: 'Poc!', prop: 1 },
  { id: 'asfalto', nome: 'Asfalto', prop: 3 / 4 },
  { id: 'cavalheiro', nome: 'Cavalheiro', prop: 3 / 4 },
];
/** O atlas é uma textura só, dividida em casas quadradas. */
// 8 por 4: a textura precisa ter lados que sejam potência de 2
export const COLUNAS = 8;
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
