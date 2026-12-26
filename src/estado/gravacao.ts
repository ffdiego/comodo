import { ArmazenamentoClaude } from '../armazenamento/claude';
import { ArmazenamentoNavegador } from '../armazenamento/navegador';
import { COLECOES, type Armazenamento, type DadosBrutos } from '../armazenamento/tipos';
import { derivar } from '../geometria';
import { migrar } from '../modelo/migrar';
import { emTexto } from '../modelo/texto';
import type { Colecao, Dados, MovelProprio, PrecoAnotado, Versao } from '../modelo/tipos';
import { limparMinha, limparMontagem, limparPlanta, limparVersao, validar } from '../modelo/validacao';
import { atualizarInterruptores, completar } from '../plantas';
import { colecaoDe } from '../prontas';
import { T } from '../catalogo';
import { atualizar, dadosIniciais, e, montar, recalcular } from './loja';
import { lembrado, lembrar } from './preferencias';
import { $ } from '../ui/dom';

type Chave = `${Colecao}/${string}`;
/** O que mudou aqui e ainda não foi salvo. */
export const pendentes = new Set<Chave>();
/** Como cada coisa está guardada, para saber o que mudou de verdade. */
const salvos = new Map<Chave, string>();
let onde: Armazenamento | null = null;
let carregado = false;
let gravando = false;
let espera = 0;
/** nenhuma planta foi gravada ainda: a que está na tela é o exemplo que vem no aplicativo */
let soExemplo = false;
let ocupado = () => false;
let aoAbrir = () => {};

const partes = (k: Chave): [Colecao, string] => {
  const i = k.indexOf('/');
  return [k.slice(0, i) as Colecao, k.slice(i + 1)];
};
const daqui = (k: Chave): unknown => {
  const [c, id] = partes(k);
  return e.dados[c][id];
};
const igual = (k: Chave): boolean => {
  const v = daqui(k);
  return (v ? emTexto(v) : undefined) === salvos.get(k);
};

let erro = '';
/** Mostra no alto se falta salvar. */
function situar(): void {
  const falta = pendentes.size > 0;
  $('save').textContent = !onde ? 'Abrindo…' : gravando ? 'Salvando…' : erro || (falta ? 'Falta salvar' : onde.salvo);
  $('salvar').hidden = $('descartar').hidden = !falta || !carregado;
  $<HTMLButtonElement>('salvar').disabled = $<HTMLButtonElement>('descartar').disabled = gravando;
}

export const marcar = (c: Colecao, id: string): void => void pendentes.add(`${c}/${id}`);
/** Chamada depois de cada mudança. Não salva: isso é do botão Salvar. */
export function anotar(): void {
  erro = '';
  if (carregado) for (const k of pendentes) if (igual(k)) pendentes.delete(k); // desfez, ou voltou ao que era
  situar();
  clearTimeout(espera);
  espera = window.setTimeout(guardarRascunho, 400);
}

/** O que falta salvar também fica neste navegador, para não se perder se a página fechar. */
function guardarRascunho(): void {
  if (!carregado) return;
  clearTimeout(espera);
  lembrar('rascunho', pendentes.size ? JSON.stringify([...pendentes].map((k) => [k, daqui(k) ?? null])) : '');
}
function recuperarRascunho(): void {
  if (pendentes.size) return;
  let L: unknown;
  try {
    L = JSON.parse(lembrado('rascunho') || '[]');
  } catch {
    return;
  }
  if (!Array.isArray(L)) return;
  for (const [k, v] of L as [Chave, unknown][]) {
    if (typeof k !== 'string') continue;
    const [c, id] = partes(k);
    if (!COLECOES.includes(c)) continue;
    const limpo = v == null ? null : limpar(c, v);
    if (limpo) Object.assign(e.dados[c], { [id]: limpo });
    else if (v == null) delete e.dados[c][id];
    else continue;
    pendentes.add(k);
  }
}

export async function salvar(): Promise<void> {
  if (!onde || !carregado || gravando || !pendentes.size) return;
  if (soExemplo) {
    // a primeira gravação guarda também a planta do exemplo; senão, ela sumiria quando outra fosse importada
    for (const id of Object.keys(e.dados.plantas)) marcar('plantas', id);
    soExemplo = false;
  }
  gravando = true;
  erro = '';
  situar();
  try {
    for (const k of [...pendentes]) {
      const [c, id] = partes(k);
      const valor = e.dados[c][id];
      const texto = valor && emTexto(valor);
      if (valor) await onde.gravar(c, id, valor);
      else await onde.apagar(c, id);
      if (texto) salvos.set(k, texto);
      else salvos.delete(k);
      if (igual(k)) pendentes.delete(k); // pode ter mudado de novo enquanto salvava
    }
  } catch {
    erro = 'Não consegui salvar. Tente de novo.';
  }
  gravando = false;
  guardarRascunho();
  situar();
}
/** Volta tudo ao que estava salvo. */
export function descartar(): void {
  if (!carregado || gravando) return;
  pendentes.clear();
  erro = '';
  const guardado: DadosBrutos = { plantas: [], montagens: [], decoracoes: [], catalogo: [], precos: [], versoes: [] };
  for (const [k, texto] of salvos) {
    const [c, id] = partes(k);
    guardado[c].push([id, JSON.parse(texto)]);
  }
  receber(guardado);
  guardarRascunho();
  situar();
}

const movelValido = (v: unknown): v is MovelProprio => {
  const m = v as MovelProprio | null;
  return !!m && typeof m.n === 'string' && !!T[m.base] && [m.w, m.d, m.h].every(Number.isFinite);
};
const precoValido = (v: unknown): v is PrecoAnotado => {
  const p = v as PrecoAnotado | null;
  return !!p && Number.isFinite(p.v) && p.v >= 0;
};
/** Confere o que veio de fora. undefined = não serve. */
function limpar(c: Colecao, v: unknown): Dados[Colecao][string] | undefined {
  if (c === 'plantas') return validar(v).length ? undefined : completar(limparPlanta(v));
  if (c === 'montagens') return limparMontagem(v);
  if (c === 'decoracoes') {
    const m = limparMinha(v) ?? undefined;
    if (m) atualizarInterruptores(e.dados.plantas[m.planta], m.itens);
    return m;
  }
  if (c === 'precos') return precoValido(v) ? { v: v.v } : undefined;
  return movelValido(v) ? v : undefined;
}
/** Lê as versões antigas, da casa toda, uma vez só: depois disso já existe montagem gravada. */
function migrarAntigas(veio: DadosBrutos): boolean {
  if (!veio.versoes.length || veio.montagens.length || veio.decoracoes.length || pendentes.size) return false;
  const { plantas } = e.dados;
  const antigas = veio.versoes
    .filter(([, v]) => plantas[(v as Versao | null)?.planta ?? ''])
    .map(([id, v]): [string, Versao] => {
      const limpa = limparVersao(v as Versao);
      atualizarInterruptores(plantas[limpa.planta], limpa.itens);
      return [id, limpa];
    });
  const m = migrar(antigas, lembrado('cur'), (id) => ({
    G: derivar(plantas[id]!),
    prontas: colecaoDe(id, plantas[id]!).prontas,
  }));
  for (const c of ['montagens', 'decoracoes'] as const) {
    Object.assign(e.dados[c], m[c]);
    for (const id of Object.keys(m[c])) marcar(c, id);
  }
  return pendentes.size > 0;
}
/**
 * Junta o que chegou com o que está na tela. O que mudou aqui e ainda não foi salvo vence. O que chegou igual fica
 * como está, para nada piscar.
 */
function receber(veio: DadosBrutos): void {
  if (gravando || ocupado()) return;
  const d = e.dados;
  let mudou = false;
  soExemplo = !veio.plantas.length;
  for (const c of COLECOES) {
    const vistos = new Set<string>();
    for (const [id, v] of veio[c]) {
      const k: Chave = `${c}/${id}`;
      const limpo = limpar(c, v);
      vistos.add(id);
      if (!limpo) continue;
      const texto = emTexto(limpo);
      salvos.set(k, texto);
      const aqui = d[c][id];
      if (pendentes.has(k) || (aqui && emTexto(aqui) === texto)) continue;
      Object.assign(d[c], { [id]: limpo });
      mudou = true;
    }
    for (const k of [...salvos.keys()]) if (k.startsWith(`${c}/`) && !vistos.has(partes(k)[1])) salvos.delete(k);
    // sem planta gravada, fica a do exemplo na tela
    if (c === 'plantas' && soExemplo) continue;
    for (const id of Object.keys(d[c]))
      if (!vistos.has(id) && !pendentes.has(`${c}/${id}`)) {
        delete d[c][id];
        mudou = true;
      }
  }
  if (!Object.keys(d.plantas).length) d.plantas = dadosIniciais().plantas;
  const primeira = !carregado;
  let migrou = false;
  if (primeira) {
    recuperarRascunho();
    migrou = migrarAntigas(veio);
    if (d.plantas[lembrado('planta')]) e.planta = lembrado('planta');
  }
  if (!d.plantas[e.planta]) {
    e.planta = Object.keys(d.plantas)[0]!;
    e.sel = null;
  }
  carregado = true;
  if (primeira || mudou) {
    recalcular();
    montar();
    if (primeira) aoAbrir();
    atualizar();
  }
  anotar();
  if (migrou) void salvar();
}

/** Escolhe onde salvar e carrega o que já existe. */
export async function conectar(estaOcupado: () => boolean, abriu: () => void): Promise<void> {
  addEventListener('beforeunload', (ev) => pendentes.size && ev.preventDefault());
  addEventListener('pagehide', guardarRascunho);
  ocupado = estaOcupado;
  aoAbrir = abriu;
  const local = () => {
    if (carregado) return;
    onde = new ArmazenamentoNavegador();
    onde.ouvir(receber, () => {});
  };
  const limite = setTimeout(local, 12_000);
  const claude = await ArmazenamentoClaude.abrir();
  if (carregado) return;
  if (!claude) {
    clearTimeout(limite);
    return local();
  }
  onde = claude;
  claude.ouvir(
    (d) => {
      if (onde !== claude) return; // já caiu para o modo local nesta sessão
      clearTimeout(limite);
      receber(d);
    },
    () => {
      if (!carregado) {
        clearTimeout(limite);
        local();
      } else {
        erro = 'Sem conexão. Recarregue antes de editar.';
        situar();
      }
    },
  );
}
