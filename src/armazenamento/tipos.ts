import type { Colecao, Dados } from '../modelo/tipos';

/** Onde os dados moram. Um servidor próprio, no futuro, só precisa implementar isto. */
export interface Armazenamento {
  /** frase da barra quando está tudo salvo */
  readonly salvo: string;
  /** Chama `chegou` com tudo o que existe, agora e a cada mudança feita em outro lugar. */
  ouvir(chegou: (d: DadosBrutos) => void, falhou: () => void): void;
  gravar(colecao: Colecao, id: string, valor: Dados[Colecao][string]): Promise<void>;
  apagar(colecao: Colecao, id: string): Promise<void>;
}
/** Ainda sem conferir: pode vir de uma versão antiga ou de outra pessoa. */
export type DadosBrutos = Record<Colecao, [id: string, valor: unknown][]>;
export const COLECOES: Colecao[] = ['plantas', 'versoes', 'catalogo'];
