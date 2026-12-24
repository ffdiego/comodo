import type { Colecao } from '../modelo/tipos';
import { LIDAS, type Armazenamento, type DadosBrutos } from './tipos';

const CHAVE = 'estudio';
type Guardado = Partial<Record<keyof DadosBrutos, Record<string, unknown>>>;

/** Guarda no próprio navegador. Usado fora do Claude e quando a conexão falha. */
export class ArmazenamentoNavegador implements Armazenamento {
  readonly salvo = 'Salvo neste navegador';
  private ler(): Guardado {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
      return v?.D ?? {};
    } catch {
      return {};
    }
  }
  private escrever(d: Guardado): void {
    localStorage.setItem(CHAVE, JSON.stringify({ D: d }));
  }
  ouvir(chegou: (d: DadosBrutos) => void): void {
    const d = this.ler();
    chegou(Object.fromEntries(LIDAS.map((c) => [c, Object.entries(d[c] ?? {})])) as DadosBrutos);
  }
  async gravar(c: Colecao, id: string, valor: unknown): Promise<void> {
    const d = this.ler();
    (d[c] ??= {})[id] = valor;
    this.escrever(d);
  }
  async apagar(c: Colecao, id: string): Promise<void> {
    const d = this.ler();
    delete d[c]?.[id];
    this.escrever(d);
  }
}
