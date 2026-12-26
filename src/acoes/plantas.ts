import { lerPlanta, TAMANHO_MAXIMO, type Leitura } from '../modelo/arquivo';
import { novoId } from '../modelo/texto';
import { FORMATO_PLANTA, type Planta } from '../modelo/tipos';
import { marcar, anotar } from '../estado/gravacao';
import { esquecer } from '../estado/historico';
import { atualizar, e, limparFerramentas, montar, recalcular } from '../estado/loja';
import { lembrar } from '../estado/preferencias';
import { enquadrar } from '../ui/vistas';
import { PLANTA_INICIAL, completar, plantaIncluida } from '../plantas';

export function abrirPlanta(id: string): void {
  Object.assign(e, { planta: id, sel: null, foco: '', corte: '', trava: null });
  limparFerramentas();
  lembrar('planta', id);
  recalcular();
  montar();
  enquadrar();
  atualizar();
}
/** Guarda uma planta nova e abre. */
export function adicionarPlanta(p: Planta, id = novoId('p')): void {
  e.dados.plantas[id] = p;
  marcar('plantas', id);
  esquecer();
  anotar();
  abrirPlanta(id);
}
/** Põe uma planta que vem no aplicativo entre as da pessoa. */
export const adicionarIncluida = (id: string): void => adicionarPlanta(plantaIncluida(id), id);
export function importarTexto(texto: string): Leitura {
  const r = lerPlanta(texto);
  if (r.ok) adicionarPlanta(completar(r.planta));
  return r;
}
export async function importarArquivo(f: File): Promise<Leitura> {
  if (f.size > TAMANHO_MAXIMO) return { ok: false, erros: ['O arquivo é grande demais para ser uma planta.'] };
  return importarTexto(await f.text());
}
export const plantaVazia = (): Planta => ({
  formato: FORMATO_PLANTA,
  nome: 'Nova planta',
  peDireito: 260,
  notas: '',
  paredes: [],
  aberturas: [],
  comodos: [],
  blocos: [],
  fixos: [],
});
export const podeExcluirPlanta = (): boolean => Object.keys(e.dados.plantas).length > 1 && e.planta !== PLANTA_INICIAL;
/** Exclui a planta aberta com todas as decorações feitas nela. */
export function excluirPlanta(): void {
  if (!podeExcluirPlanta()) return;
  const id = e.planta;
  for (const [k, m] of Object.entries(e.dados.decoracoes))
    if (m.planta === id) {
      delete e.dados.decoracoes[k];
      marcar('decoracoes', k);
    }
  delete e.dados.montagens[id];
  marcar('montagens', id);
  delete e.dados.plantas[id];
  marcar('plantas', id);
  esquecer();
  anotar();
  abrirPlanta(Object.keys(e.dados.plantas)[0]!);
}
