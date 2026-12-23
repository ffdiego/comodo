import { comDecoracaoPadrao, lerPlanta, TAMANHO_MAXIMO, type Leitura } from '../modelo/arquivo';
import { copia, novoId } from '../modelo/texto';
import { FORMATO_PLANTA, type Planta, type Versao } from '../modelo/tipos';
import { marcar, salvar } from '../estado/gravacao';
import { editar, esquecer } from '../estado/historico';
import {
  atualizar,
  e,
  limparFerramentas,
  planta,
  recalcular,
  versao,
  versaoPadrao,
  versoesEmOrdem,
} from '../estado/loja';
import { lembrar } from '../estado/preferencias';
import { enquadrar } from '../ui/vistas';
import { PLANTA_INICIAL } from '../plantas';

export function abrirVersao(id: string): void {
  e.atual = id;
  e.sel = null;
  e.foco = '';
  e.corte = '';
  limparFerramentas();
  lembrar('cur', id);
  recalcular();
  enquadrar();
  atualizar();
}
function criarVersao(v: Versao): void {
  const id = novoId('v');
  e.dados.versoes[id] = v;
  marcar('versoes', id);
  esquecer();
  salvar();
  abrirVersao(id);
}
export const duplicarVersao = (): void =>
  criarVersao({ ...copia(versao()), nome: `Cópia de ${versao().nome}`.slice(0, 60), ord: Date.now() });

export function excluirVersao(): void {
  if (versoesEmOrdem().length < 2) return;
  delete e.dados.versoes[e.atual];
  marcar('versoes', e.atual);
  esquecer();
  salvar();
  abrirVersao(versoesEmOrdem()[0]![0]);
}

// ---------- plantas base ----------
/** Guarda uma planta nova e abre uma versão com a decoração padrão dela. */
export function adicionarPlanta(p: Planta): void {
  const id = novoId('p');
  e.dados.plantas[id] = p;
  marcar('plantas', id);
  criarVersao(versaoPadrao(id, p));
}
export function importarTexto(texto: string): Leitura {
  const r = lerPlanta(texto);
  if (r.ok) adicionarPlanta(r.planta);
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
/** Abre a versão mais antiga de uma planta, ou cria uma se ela não tiver nenhuma. */
export function abrirPlanta(id: string): void {
  const v = versoesEmOrdem().find(([, q]) => q.planta === id);
  if (v) abrirVersao(v[0]);
  else criarVersao(versaoPadrao(id, e.dados.plantas[id]!));
}
export const podeExcluirPlanta = (): boolean =>
  Object.keys(e.dados.plantas).length > 1 && versao().planta !== PLANTA_INICIAL;
/** Exclui a planta aberta com todas as versões dela. */
export function excluirPlanta(): void {
  if (!podeExcluirPlanta()) return;
  const id = versao().planta;
  for (const [k, v] of Object.entries(e.dados.versoes))
    if (v.planta === id) {
      delete e.dados.versoes[k];
      marcar('versoes', k);
    }
  delete e.dados.plantas[id];
  marcar('plantas', id);
  esquecer();
  salvar();
  const outra = versoesEmOrdem()[0];
  if (outra) abrirVersao(outra[0]);
  else abrirPlanta(Object.keys(e.dados.plantas)[0]!);
}

// ---------- decoração padrão ----------
export const novaDaPadrao = (): void => criarVersao(versaoPadrao(versao().planta, planta()));
/** A versão aberta passa a ser o ponto de partida de toda versão nova desta planta. */
export const definirPadrao = (): void =>
  editar(
    () => {
      e.dados.plantas[versao().planta] = comDecoracaoPadrao(planta(), versao(), versao().nome);
    },
    '',
    'p',
  );
export const tirarPadrao = (): void =>
  editar(
    () => {
      delete planta().decoracaoPadrao;
    },
    '',
    'p',
  );
