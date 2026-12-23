import type { Colecao } from '../modelo/tipos';
import { COLECOES, type Armazenamento, type DadosBrutos } from './tipos';

interface Retrato {
  metadata?: { fromCache?: boolean };
  docs: { id: string; data(): unknown }[];
}
interface Banco {
  collection(nome: string): {
    onSnapshot(ok: (s: Retrato) => void, erro: () => void): void;
    doc(id: string): { set(v: unknown): Promise<unknown>; delete(): Promise<unknown> };
  };
}
interface Downloads {
  save(a: { filename: string; data: Blob }): Promise<unknown>;
}
export interface ClaudeHost {
  use?(nome: 'db'): Promise<Banco | null>;
  use?(nome: 'downloads'): Promise<Downloads | null>;
  hot?: { snapshot?(f: () => unknown): void; ready?(f: (d: unknown) => void): void; data?: unknown };
}
declare global {
  interface Window {
    claude?: ClaudeHost;
  }
}

/** Banco da página quando ela roda como artifact no Claude. */
export class ArmazenamentoClaude implements Armazenamento {
  readonly salvo = 'Salvo';
  private constructor(private db: Banco) {}
  static async abrir(): Promise<ArmazenamentoClaude | null> {
    try {
      const db = await window.claude?.use?.('db');
      return db ? new ArmazenamentoClaude(db) : null;
    } catch {
      return null;
    }
  }
  ouvir(chegou: (d: DadosBrutos) => void, falhou: () => void): void {
    const veio: Partial<DadosBrutos> = {};
    for (const c of COLECOES)
      this.db.collection(c).onSnapshot((s) => {
        if (s.metadata?.fromCache) return; // o cache pode estar velho ou vazio
        veio[c] = s.docs.map((d) => [d.id, JSON.parse(JSON.stringify(d.data()))]);
        if (COLECOES.every((k) => veio[k])) chegou(veio as DadosBrutos);
      }, falhou);
  }
  async gravar(c: Colecao, id: string, valor: unknown): Promise<void> {
    await this.db
      .collection(c)
      .doc(id)
      .set(JSON.parse(JSON.stringify(valor)));
  }
  async apagar(c: Colecao, id: string): Promise<void> {
    await this.db.collection(c).doc(id).delete();
  }
}
