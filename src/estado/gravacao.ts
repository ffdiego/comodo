import { ArmazenamentoClaude } from '../armazenamento/claude';
import { ArmazenamentoNavegador } from '../armazenamento/navegador';
import { COLECOES, type Armazenamento, type DadosBrutos } from '../armazenamento/tipos';
import type { Colecao, MovelProprio, Versao } from '../modelo/tipos';
import { limparPlanta, limparVersao, validar } from '../modelo/validacao';
import { T } from '../catalogo';
import { atualizar, dadosIniciais, e, recalcular, versoesEmOrdem } from './loja';
import { lembrado } from './preferencias';

type Chave = `${Colecao}/${string}`;
/** O que mudou aqui e ainda não foi gravado. */
export const pendentes = new Set<Chave>();
let onde: Armazenamento | null = null;
let carregado = false;
let gravando = false;
let espera = 0;
/** nada foi gravado ainda: o que está na tela é o exemplo que vem no aplicativo */
let soExemplo = false;
let ocupado = () => false;
let aoAbrir = () => {};

export let situacao = 'Abrindo…';
const status = (t: string) => {
  situacao = t;
  const el = document.getElementById('save');
  if (el) el.textContent = t;
};

export const marcar = (c: Colecao, id: string): void => void pendentes.add(`${c}/${id}`);
export function salvar(): void {
  if (onde) status('Salvando…');
  clearTimeout(espera);
  espera = window.setTimeout(gravar, 600);
}
async function gravar(): Promise<void> {
  if (!onde || !carregado || gravando || !pendentes.size) return;
  if (soExemplo) {
    // a primeira edição guarda o exemplo inteiro; senão, os outros estilos sumiriam na próxima visita
    for (const c of COLECOES) for (const id of Object.keys(e.dados[c])) marcar(c, id);
    soExemplo = false;
  }
  gravando = true;
  try {
    for (const k of pendentes) {
      const c = k.slice(0, k.indexOf('/')) as Colecao;
      const id = k.slice(c.length + 1);
      pendentes.delete(k);
      const valor = e.dados[c][id];
      try {
        if (valor) await onde.gravar(c, id, valor);
        else await onde.apagar(c, id);
      } catch (x) {
        pendentes.add(k);
        throw x;
      }
    }
    status(onde.salvo);
  } catch {
    status('Não consegui salvar. Tento de novo na próxima mudança.');
  }
  gravando = false;
}

const movelValido = (v: unknown): v is MovelProprio => {
  const m = v as MovelProprio | null;
  return !!m && typeof m.n === 'string' && !!T[m.base] && [m.w, m.d, m.h].every(Number.isFinite);
};
/** Junta o que chegou com o que está na tela. O que mudou aqui e ainda não foi gravado vence. */
function receber(veio: DadosBrutos): void {
  if (gravando || ocupado()) return;
  const d = e.dados;
  soExemplo = !veio.plantas.length && !veio.versoes.length;
  for (const c of COLECOES) {
    // base vazia: fica o exemplo na tela, sem gravar nada até a primeira edição
    if (c !== 'catalogo' && !veio[c].length) continue;
    const vistos = new Set(veio[c].map(([id]) => id));
    for (const id of Object.keys(d[c])) if (!vistos.has(id) && !pendentes.has(`${c}/${id}`)) delete d[c][id];
    for (const [id, v] of veio[c]) {
      if (pendentes.has(`${c}/${id}`)) continue;
      if (c === 'plantas') {
        if (!validar(v).length) d.plantas[id] = limparPlanta(v);
      } else if (c === 'versoes') {
        if (v && typeof (v as Versao).planta === 'string') d.versoes[id] = limparVersao(v as Versao);
      } else if (movelValido(v)) d.catalogo[id] = v;
    }
  }
  for (const [id, v] of Object.entries(d.versoes)) if (!d.plantas[v.planta]) delete d.versoes[id];
  if (!Object.keys(d.versoes).length) {
    const i = dadosIniciais();
    d.plantas = { ...i.plantas, ...d.plantas };
    d.versoes = i.versoes;
  }
  const primeira = !carregado;
  if (primeira && d.versoes[lembrado('cur')]) e.atual = lembrado('cur');
  if (!d.versoes[e.atual]) {
    e.atual = versoesEmOrdem()[0]![0];
    e.sel = null;
  }
  carregado = true;
  recalcular();
  if (primeira) aoAbrir();
  atualizar();
  if (pendentes.size) void gravar();
  else status(onde!.salvo);
}

/** Escolhe onde salvar e carrega o que já existe. */
export async function conectar(estaOcupado: () => boolean, abriu: () => void): Promise<void> {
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
      } else status('Sem conexão. Recarregue antes de editar.');
    },
  );
}
