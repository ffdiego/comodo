import { ArmazenamentoClaude } from '../armazenamento/claude';
import { ArmazenamentoNavegador } from '../armazenamento/navegador';
import { COLECOES, type Armazenamento, type DadosBrutos } from '../armazenamento/tipos';
import { derivar } from '../geometria';
import { migrar } from '../modelo/migrar';
import type { Colecao, MovelProprio, Versao } from '../modelo/tipos';
import { limparMinha, limparMontagem, limparPlanta, limparVersao, validar } from '../modelo/validacao';
import { colecaoDe } from '../prontas';
import { T } from '../catalogo';
import { atualizar, dadosIniciais, e, montar, recalcular } from './loja';
import { lembrado } from './preferencias';

type Chave = `${Colecao}/${string}`;
/** O que mudou aqui e ainda não foi gravado. */
export const pendentes = new Set<Chave>();
let onde: Armazenamento | null = null;
let carregado = false;
let gravando = false;
let espera = 0;
/** nenhuma planta foi gravada ainda: a que está na tela é o exemplo que vem no aplicativo */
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
    // a primeira edição guarda também a planta do exemplo; senão, ela sumiria quando outra fosse importada
    for (const id of Object.keys(e.dados.plantas)) marcar('plantas', id);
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
/** Lê as versões antigas, da casa toda, uma vez só: depois disso já existe montagem gravada. */
function migrarAntigas(veio: DadosBrutos): void {
  if (!veio.versoes.length || veio.montagens.length || veio.decoracoes.length || pendentes.size) return;
  const { plantas } = e.dados;
  const antigas = veio.versoes
    .filter(([, v]) => plantas[(v as Versao | null)?.planta ?? ''])
    .map(([id, v]): [string, Versao] => [id, limparVersao(v as Versao)]);
  const m = migrar(antigas, lembrado('cur'), (id) => ({
    G: derivar(plantas[id]!),
    prontas: colecaoDe(id, plantas[id]!).prontas,
  }));
  for (const c of ['montagens', 'decoracoes'] as const) {
    Object.assign(e.dados[c], m[c]);
    for (const id of Object.keys(m[c])) marcar(c, id);
  }
}
/** Junta o que chegou com o que está na tela. O que mudou aqui e ainda não foi gravado vence. */
function receber(veio: DadosBrutos): void {
  if (gravando || ocupado()) return;
  const d = e.dados;
  soExemplo = !veio.plantas.length;
  for (const c of COLECOES) {
    // sem planta gravada, fica a do exemplo na tela
    if (c === 'plantas' && soExemplo) continue;
    const vistos = new Set(veio[c].map(([id]) => id));
    for (const id of Object.keys(d[c])) if (!vistos.has(id) && !pendentes.has(`${c}/${id}`)) delete d[c][id];
    for (const [id, v] of veio[c]) {
      if (pendentes.has(`${c}/${id}`)) continue;
      if (c === 'plantas') {
        if (!validar(v).length) d.plantas[id] = limparPlanta(v);
      } else if (c === 'montagens') d.montagens[id] = limparMontagem(v);
      else if (c === 'decoracoes') {
        const m = limparMinha(v);
        if (m) d.decoracoes[id] = m;
      } else if (movelValido(v)) d.catalogo[id] = v;
    }
  }
  if (!Object.keys(d.plantas).length) d.plantas = dadosIniciais().plantas;
  const primeira = !carregado;
  if (primeira) migrarAntigas(veio);
  if (primeira && d.plantas[lembrado('planta')]) e.planta = lembrado('planta');
  if (!d.plantas[e.planta]) {
    e.planta = Object.keys(d.plantas)[0]!;
    e.sel = null;
  }
  carregado = true;
  recalcular();
  montar();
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
