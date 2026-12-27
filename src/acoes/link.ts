import { trocar, trocarMontagem } from '../estado/historico';
import { decoracaoDo, e, montagem, planta, prontasDo } from '../estado/loja';
import { escreverLink, lerLink, type Link } from '../modelo/link';
import { emId } from '../modelo/texto';
import type { Planta } from '../modelo/tipos';
import { PLANTAS_INCLUIDAS, plantaIncluida } from '../plantas';
import { estiloAtual, focar } from './decoracoes';
import { abrirPlanta, adicionarIncluida } from './plantas';

const vemNoAplicativo = (id: string) => Object.hasOwn(PLANTAS_INCLUIDAS, id);
/** Planta do aplicativo de que esta partiu: é o nome que vale também no navegador de quem recebe o link. */
const origem = (id: string, p: Planta): string => [p.colecao, id].find((k) => k && vemNoAplicativo(k)) ?? '';

const nomes = new Map<string, Record<string, string>>();
/** Nome de cada cômodo no link, pelo id. Sai da planta do aplicativo, porque a pessoa pode ter trocado o nome na dela. */
function comodosDoLink(id: string): Record<string, string> {
  if (!nomes.has(id)) nomes.set(id, Object.fromEntries(plantaIncluida(id).comodos.map((c) => [c.id, emId(c.nome)])));
  return nomes.get(id)!;
}
/** estilo/layout do cômodo, ou '' quando a decoração é da pessoa: ela só existe neste navegador. */
const decoNoLink = (comodo: string): string => {
  const { id, minha } = decoracaoDo(comodo);
  return minha ? '' : id.slice(comodo.length + 1);
};

/** Link do que está na tela, ou '' se a planta não vem no aplicativo. */
export function linkAtual(): string {
  const id = origem(e.planta, planta());
  if (!id) return '';
  const nome = comodosDoLink(id);
  if (nome[e.foco]) return escreverLink({ planta: id, comodo: nome[e.foco]!, deco: decoNoLink(e.foco), outros: {} });
  const deco = estiloAtual();
  const outros: Link['outros'] = {};
  for (const c of planta().comodos) {
    const d = decoNoLink(c.id);
    if (nome[c.id] && d && d !== deco) outros[nome[c.id]!] = d;
  }
  return escreverLink({ planta: id, comodo: '', deco, outros });
}

/** Mostra o que o link diz. O que ele não diz, ou o que não existe mais, fica como está. */
export function abrirLink(hash: string): void {
  const link = lerLink(hash);
  if (!link || !vemNoAplicativo(link.planta)) return;
  if (origem(e.planta, planta()) !== link.planta) {
    const minha = Object.entries(e.dados.plantas).find(([id, p]) => origem(id, p) === link.planta)?.[0];
    if (minha) abrirPlanta(minha);
    else adicionarIncluida(link.planta);
  }
  const nome = comodosDoLink(link.planta);
  const comodos = planta().comodos.map((c) => c.id);
  const aberto = comodos.find((c) => link.comodo && nome[c] === link.comodo) ?? '';
  const novas: Record<string, string> = {};
  for (const c of comodos) {
    if (link.comodo && c !== aberto) continue;
    const deco = link.outros[nome[c] ?? ''] ?? link.deco;
    // layout que não existe mais: vale o arranjo original do estilo
    const ids = [`${c}/${deco}`, `${c}/${deco.split('/')[0]}`];
    const id = ids.find((k) => prontasDo(c).some((p) => p.id === k));
    if (id && id !== decoracaoDo(c).id) novas[c] = id;
  }
  if (Object.keys(novas).length) trocar(() => trocarMontagem({ comodos: { ...montagem().comodos, ...novas } }));
  if (aberto !== e.foco) focar(aberto);
}

let ligado = false;
/** Deixa o endereço da página igual ao que está na tela, sem encher o botão Voltar do navegador. */
export function atualizarEndereco(): void {
  if (!ligado) return;
  const novo = linkAtual();
  if (novo !== location.hash) history.replaceState(history.state, '', novo || location.pathname + location.search);
}
/** Chamada quando os dados já abriram. Dentro do Claude o endereço não é da página, então não há link. */
export function ligarLink(): void {
  if (ligado || window.claude) return;
  abrirLink(location.hash);
  ligado = true;
  atualizarEndereco();
  addEventListener('hashchange', () => {
    abrirLink(location.hash);
    atualizarEndereco();
  });
}
